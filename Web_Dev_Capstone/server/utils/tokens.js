const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');

const ACCESS_TTL = '15m';
const REFRESH_TTL = '7d';

const accessSecret = () => process.env.JWT_SECRET;
const refreshSecret = () =>
  process.env.JWT_REFRESH_SECRET || `${process.env.JWT_SECRET}_refresh`;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const signAccessToken = (id) => jwt.sign({ id }, accessSecret(), { expiresIn: ACCESS_TTL });

const signRefreshToken = (id) =>
  jwt.sign({ id, jti: crypto.randomUUID() }, refreshSecret(), { expiresIn: REFRESH_TTL });

const verifyRefreshToken = (token) => jwt.verify(token, refreshSecret());

// Naya access + refresh token banata hai aur refresh token ka HASH database mein rakhta hai
// (asli token nahi), taaki DB leak ho to bhi koi session hijack na kar sake.
// Ek user ke max 5 active sessions (devices) rakhe jaate hain.
async function issueSession(user) {
  const token = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);
  await User.updateOne(
    { _id: user._id },
    { $push: { refreshTokens: { $each: [hashToken(refreshToken)], $slice: -5 } } }
  );
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar || '',
    token,
    refreshToken,
  };
}

module.exports = {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  issueSession,
};
