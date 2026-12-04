const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const httpError = require('../utils/httpError');
const { isEmail, isText } = require('../middleware/validate');
const { hashToken, verifyRefreshToken, issueSession } = require('../utils/tokens');

// ---------- Validation rules (routes mein validate() ke saath use hote hain) ----------
exports.registerRules = (b) => {
  const errors = [];
  if (!isText(b.name, 2, 60)) errors.push('Name must be 2 to 60 characters');
  if (!isEmail(b.email)) errors.push('Enter a valid email address');
  if (typeof b.password !== 'string' || b.password.length < 6) errors.push('Password must be at least 6 characters');
  return errors;
};

exports.loginRules = (b) => {
  const errors = [];
  if (!isEmail(b.email)) errors.push('Enter a valid email address');
  if (!b.password) errors.push('Password is required');
  return errors;
};

// ---------- Email / password auth ----------
exports.register = async (req, res) => {
  const { name, email, password, role } = req.body;

  const exists = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (exists) throw httpError(400, 'Email already registered');

  // Admin role signup se nahi milta (seed script se banta hai)
  const safeRole = role === 'organizer' ? 'organizer' : 'user';
  const user = await User.create({ name, email, password, role: safeRole });

  res.status(201).json(await issueSession(user));
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw httpError(401, 'Invalid email or password');
  }

  res.json(await issueSession(user));
};

// Refresh token se naya access token (aur naya refresh token: rotation)
exports.refresh = async (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) throw httpError(400, 'Refresh token is required');

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (e) {
    throw httpError(401, 'Refresh token invalid or expired');
  }

  const hash = hashToken(refreshToken);
  // Purana token DB se hata do; agar mila hi nahi to token pehle use ho chuka hai ya logout ho chuka hai
  const user = await User.findOneAndUpdate(
    { _id: decoded.id, refreshTokens: hash },
    { $pull: { refreshTokens: hash } },
    { new: true }
  );
  if (!user) throw httpError(401, 'Refresh token is no longer valid');

  res.json(await issueSession(user));
};

exports.logout = async (req, res) => {
  const { refreshToken } = req.body || {};
  if (refreshToken) {
    await User.updateOne({ _id: req.user._id }, { $pull: { refreshTokens: hashToken(refreshToken) } });
  }
  res.json({ message: 'Logged out' });
};

exports.getMe = (req, res) => {
  res.json(req.user);
};

exports.updateMe = async (req, res) => {
  const { name, currentPassword, newPassword } = req.body || {};
  const user = await User.findById(req.user._id).select('+password');

  if (name !== undefined) {
    if (!isText(name, 2, 60)) throw httpError(400, 'Name must be 2 to 60 characters');
    user.name = name.trim();
  }

  if (newPassword) {
    if (newPassword.length < 6) throw httpError(400, 'New password must be at least 6 characters');
    if (user.password && !(await user.matchPassword(currentPassword || ''))) {
      throw httpError(400, 'Current password is incorrect');
    }
    user.password = newPassword;
  }

  await user.save();
  res.json(user);
};

// ---------- GitHub OAuth (bina passport, seedha OAuth 2.0 flow) ----------
const githubConfigured = () =>
  Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);

const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
const serverUrl = () => (process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, '');
const callbackUrl = () => `${serverUrl()}/api/auth/github/callback`;

const redirectError = (res, message) =>
  res.redirect(`${clientUrl()}/oauth/success#error=${encodeURIComponent(message)}`);

exports.providers = (req, res) => {
  res.json({ github: githubConfigured() });
};

// Step 1: user ko GitHub ke login page par bhejo
exports.githubStart = (req, res) => {
  if (!githubConfigured()) return redirectError(res, 'GitHub login is not configured on this server');

  // state = CSRF se bachne ke liye chhota signed token
  const state = jwt.sign({ n: crypto.randomBytes(8).toString('hex') }, process.env.JWT_SECRET, { expiresIn: '10m' });
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: callbackUrl(),
    scope: 'read:user user:email',
    state,
  });
  res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
};

// Step 2: GitHub user ko wapas bhejta hai ?code=... ke saath
exports.githubCallback = async (req, res) => {
  try {
    if (!githubConfigured()) return redirectError(res, 'GitHub login is not configured on this server');

    const { code, state, error } = req.query;
    if (error) return redirectError(res, 'GitHub login was cancelled');
    if (!code || !state) return redirectError(res, 'Invalid GitHub response');

    try {
      jwt.verify(String(state), process.env.JWT_SECRET);
    } catch (e) {
      return redirectError(res, 'Login session expired, please try again');
    }

    // code ko access token se badlo
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: callbackUrl(),
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) return redirectError(res, 'Could not get access from GitHub');

    const headers = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'bookmyshow-capstone',
    };

    const profile = await (await fetch('https://api.github.com/user', { headers })).json();
    if (!profile || !profile.id) return redirectError(res, 'Could not read your GitHub profile');

    // Sirf verified email use karo
    let email;
    const emailRes = await fetch('https://api.github.com/user/emails', { headers });
    if (emailRes.ok) {
      const emails = await emailRes.json();
      const primary = Array.isArray(emails) && (emails.find((e) => e.primary && e.verified) || emails.find((e) => e.verified));
      if (primary) email = primary.email;
    }
    if (!email) email = `${profile.id}+${profile.login}@users.noreply.github.com`;
    email = email.toLowerCase();

    const githubId = String(profile.id);
    let user = await User.findOne({ githubId });

    if (!user) {
      // Same email ka account pehle se hai to usse GitHub se jod do
      user = await User.findOne({ email });
      if (user) {
        user.githubId = githubId;
        if (!user.avatar) user.avatar = profile.avatar_url || '';
        await user.save();
      } else {
        user = await User.create({
          name: profile.name || profile.login,
          email,
          githubId,
          avatar: profile.avatar_url || '',
        });
      }
    }

    const session = await issueSession(user);
    // Tokens URL ke #fragment mein bhejte hain (fragment server logs mein nahi jaata)
    const frag = new URLSearchParams({ token: session.token, refreshToken: session.refreshToken });
    res.redirect(`${clientUrl()}/oauth/success#${frag.toString()}`);
  } catch (err) {
    console.error('GitHub OAuth error:', err.message);
    redirectError(res, 'GitHub login failed, please try again');
  }
};
