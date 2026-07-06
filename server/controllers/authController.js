const User = require('../models/User');
const UserPreference = require('../models/UserPreference');
const Notification = require('../models/Notification');
const jwt = require('jsonwebtoken');
const { logEvent } = require('../services/auditService');

// Generate Access Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secret', {
    expiresIn: process.env.JWT_EXPIRE || '15m',
  });
};

// Generate Refresh Token
const generateRefreshToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET || 'refreshsecret', {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d',
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { username, email, password, role } = req.body;

    // Check if user already exists
    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'Username or email already exists',
      });
    }

    // Determine role - default to student. Allow setting admin only if no admins exist or explicitly allowed (for demo, allow admin designation)
    const userRole = role === 'admin' ? 'admin' : 'student';

    // Create user
    const user = await User.create({
      username,
      email,
      password,
      role: userRole,
    });

    // Create default user preferences
    await UserPreference.create({
      user: user._id,
      theme: 'light',
      emailNotificationsEnabled: true,
      browserNotificationsEnabled: true,
    });

    // Create welcome notification
    await Notification.create({
      user: user._id,
      message: `Welcome to Student Task Tracker, ${username}! Get started by creating your first task.`,
      type: 'system',
    });

    // Log registration event
    await logEvent({
      userId: user._id,
      action: 'USER_REGISTER',
      details: { username, email, role: userRole },
      req,
    });

    // Generate tokens
    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Save refresh token to user
    user.refreshToken = refreshToken;
    await user.save();

    // Set token in HTTP-only cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000, // 15 mins
    });

    res.status(201).json({
      success: true,
      token,
      refreshToken,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Get user and select password field
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      await logEvent({
        userId: null,
        action: 'LOGIN_FAILURE',
        details: { email, reason: 'Invalid email' },
        req,
      });
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      await logEvent({
        userId: user._id,
        action: 'LOGIN_FAILURE',
        details: { email, reason: 'Invalid password' },
        req,
      });
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Generate tokens
    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Save refresh token
    user.refreshToken = refreshToken;
    await user.save();

    // Log success login
    await logEvent({
      userId: user._id,
      action: 'LOGIN_SUCCESS',
      details: { email },
      req,
    });

    // Set token in HTTP-only cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000, // 15 mins
    });

    res.status(200).json({
      success: true,
      token,
      refreshToken,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user & clear tokens
// @route   POST /api/auth/logout
// @access  Private
const logout = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (user) {
      user.refreshToken = null;
      await user.save();

      await logEvent({
        userId: user._id,
        action: 'LOGOUT',
        details: { username: user.username },
        req,
      });
    }

    // Clear HTTP-only cookie
    res.clearCookie('token');

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh access token using refresh token
// @route   POST /api/auth/refresh
// @access  Public
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token is required',
      });
    }

    // Verify token
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'refreshsecret');

    // Check user and match saved token
    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token',
      });
    }

    // Generate new access token
    const token = generateToken(user._id);

    // Set cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000,
    });

    res.status(200).json({
      success: true,
      token,
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Token verification failed, please log in again',
    });
  }
};

// @desc    Get current user profile & preferences
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const preferences = await UserPreference.findOne({ user: req.user.id });

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
      preferences: preferences || {
        theme: 'light',
        emailNotificationsEnabled: true,
        browserNotificationsEnabled: true,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user preferences
// @route   PUT /api/auth/preferences
// @access  Private
const updatePreferences = async (req, res, next) => {
  try {
    const { theme, emailNotificationsEnabled, browserNotificationsEnabled } = req.body;

    let preferences = await UserPreference.findOne({ user: req.user.id });

    if (!preferences) {
      preferences = new UserPreference({ user: req.user.id });
    }

    if (theme) preferences.theme = theme;
    if (emailNotificationsEnabled !== undefined) {
      preferences.emailNotificationsEnabled = emailNotificationsEnabled;
    }
    if (browserNotificationsEnabled !== undefined) {
      preferences.browserNotificationsEnabled = browserNotificationsEnabled;
    }

    await preferences.save();

    await logEvent({
      userId: req.user.id,
      action: 'UPDATE_PREFERENCES',
      details: { theme, emailNotificationsEnabled, browserNotificationsEnabled },
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Preferences updated successfully',
      preferences,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change Password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required',
      });
    }

    // Check new password strength
    const { isValidPassword } = require('../utils/validators');
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters and contain both letters and numbers',
      });
    }

    const user = await User.findById(req.user.id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);

    if (!isMatch) {
      await logEvent({
        userId: req.user.id,
        action: 'PASSWORD_CHANGE_FAILURE',
        details: { reason: 'Incorrect current password' },
        req,
      });
      return res.status(400).json({
        success: false,
        message: 'Incorrect current password',
      });
    }

    user.password = newPassword;
    await user.save();

    await logEvent({
      userId: req.user.id,
      action: 'PASSWORD_CHANGE_SUCCESS',
      details: {},
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot Password (Mock)
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const User = require('../models/User');
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No user registered with this email address',
      });
    }

    // Mock reset token & simulation
    const resetToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '10m' });
    const resetLink = `http://localhost:5000/reset-password.html?token=${resetToken}`;

    const EmailService = require('../services/emailService');
    await EmailService.sendEmail({
      to: user.email,
      subject: 'Password Reset Request',
      body: `Hi ${user.username},

You are receiving this email because you requested a password reset.
Please click the link below or paste it into your browser within 10 minutes to reset your password:

${resetLink}

If you did not request this, please ignore this email.

Best regards,
Student Productivity Team`,
    });

    await logEvent({
      userId: user._id,
      action: 'PASSWORD_RESET_REQUESTED',
      details: { email },
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Password reset link sent to your email (mock)',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  refreshToken,
  getProfile,
  updatePreferences,
  changePassword,
  forgotPassword,
};
