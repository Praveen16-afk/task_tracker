const express = require('express');
const router = express.Router();
const {
  register,
  login,
  logout,
  refreshToken,
  getProfile,
  updatePreferences,
  changePassword,
  forgotPassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateRegister, validateLogin } = require('../middleware/validationMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, validateRegister, register);
router.post('/login', authLimiter, validateLogin, login);
router.post('/logout', protect, logout);
router.post('/refresh', refreshToken);
router.get('/profile', protect, getProfile);
router.put('/preferences', protect, updatePreferences);
router.put('/change-password', protect, changePassword);
router.post('/forgot-password', authLimiter, forgotPassword);

module.exports = router;
