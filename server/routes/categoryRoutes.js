const express = require('express');
const router = express.Router();
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect } = require('../middleware/authMiddleware');
const { validateCategory } = require('../middleware/validationMiddleware');

router.use(protect); // Secure all category routes

router.route('/')
  .get(getCategories)
  .post(validateCategory, createCategory);

router.route('/:id')
  .put(validateCategory, updateCategory)
  .delete(deleteCategory);

module.exports = router;
