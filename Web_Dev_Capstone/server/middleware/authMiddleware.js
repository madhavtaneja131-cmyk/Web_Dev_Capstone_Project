const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Login check: Authorization header mein "Bearer <token>" hona chahiye
exports.protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);

    if (!req.user) {
      return res.status(401).json({ message: 'User not found' });
    }

    next();
  } catch (error) {
    // Client is code ko dekh kar refresh token se naya access token maangta hai
    const expired = error.name === 'TokenExpiredError';
    res.status(401).json({
      message: expired ? 'Session expired, please refresh' : 'Not authorized, token invalid',
      code: expired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID',
    });
  }
};

// Role check (RBAC): sirf allowed roles ko andar jaane do
exports.authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Access denied for your role' });
  }
  next();
};
