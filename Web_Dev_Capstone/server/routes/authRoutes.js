const express = require('express');
const {
  register, login, refresh, logout, getMe, updateMe,
  registerRules, loginRules, providers, githubStart, githubCallback,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.post('/register', validate(registerRules), register);
router.post('/login', validate(loginRules), login);
router.post('/refresh', refresh);
router.post('/logout', protect, logout);

router.get('/me', protect, getMe);
router.put('/me', protect, updateMe);

// GitHub OAuth
router.get('/providers', providers);
router.get('/github', githubStart);
router.get('/github/callback', githubCallback);

module.exports = router;
