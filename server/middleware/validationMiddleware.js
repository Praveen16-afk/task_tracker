const { isValidEmail, isValidPassword, isValidObjectId, sanitizeString } = require('../utils/validators');

const validateRegister = (req, res, next) => {
  const { username, email, password } = req.body;

  if (!username || username.trim().length < 3) {
    return res.status(400).json({ success: false, message: 'Username must be at least 3 characters' });
  }

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
  }

  if (!password || !isValidPassword(password)) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters and contain both letters and numbers',
    });
  }

  // Sanitize
  req.body.username = sanitizeString(username.trim());
  req.body.email = email.trim().toLowerCase();

  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
  }

  if (!password) {
    return res.status(400).json({ success: false, message: 'Password is required' });
  }

  req.body.email = email.trim().toLowerCase();
  next();
};

const validateTask = (req, res, next) => {
  const { title, description, category, dueDate, priority, status } = req.body;

  if (!title || title.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Task title is required' });
  }

  if (title.length > 100) {
    return res.status(400).json({ success: false, message: 'Title cannot exceed 100 characters' });
  }

  if (!category || !isValidObjectId(category)) {
    return res.status(400).json({ success: false, message: 'A valid category must be provided' });
  }

  if (!dueDate || isNaN(Date.parse(dueDate))) {
    return res.status(400).json({ success: false, message: 'A valid due date is required' });
  }

  if (priority && !['low', 'medium', 'high'].includes(priority)) {
    return res.status(400).json({ success: false, message: 'Priority must be low, medium, or high' });
  }

  if (status && !['pending', 'completed'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be pending or completed' });
  }

  // Sanitize inputs
  req.body.title = sanitizeString(title.trim());
  if (description) {
    req.body.description = sanitizeString(description.trim());
  }

  next();
};

const validateCategory = (req, res, next) => {
  const { name, color } = req.body;

  if (!name || name.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Category name is required' });
  }

  if (name.length > 50) {
    return res.status(400).json({ success: false, message: 'Category name cannot exceed 50 characters' });
  }

  if (color && !/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color) && color.length > 30) {
    return res.status(400).json({ success: false, message: 'Please provide a valid color hex code or simple name' });
  }

  req.body.name = sanitizeString(name.trim());
  if (color) {
    req.body.color = sanitizeString(color.trim());
  }

  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  validateTask,
  validateCategory,
};
