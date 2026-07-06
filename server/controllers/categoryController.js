const Category = require('../models/Category');
const Task = require('../models/Task');
const { logEvent } = require('../services/auditService');

// @desc    Get all categories (system-wide and user-specific)
// @route   GET /api/categories
// @access  Private
const getCategories = async (req, res, next) => {
  try {
    // Find all categories where user is null (system) OR matches current user
    const categories = await Category.find({
      $or: [{ user: null }, { user: req.user.id }],
    }).sort({ isSystem: -1, name: 1 }); // System categories first

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new category
// @route   POST /api/categories
// @access  Private
const createCategory = async (req, res, next) => {
  try {
    const { name, color } = req.body;

    // Check if category name already exists for this user (or is system)
    const exists = await Category.findOne({
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
      $or: [{ user: req.user.id }, { user: null }],
    });

    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'Category with this name already exists',
      });
    }

    const category = new Category({
      name,
      color,
      user: req.user.id,
      isSystem: false,
    });

    await category.save();

    // Audit Log
    await logEvent({
      userId: req.user.id,
      action: 'CREATE_CATEGORY',
      details: { categoryId: category._id, name: category.name },
      req,
    });

    res.status(201).json({
      success: true,
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a category
// @route   PUT /api/categories/:id
// @access  Private
const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, user: req.user.id });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found or you do not have permission to edit it',
      });
    }

    const { name, color } = req.body;

    // If changing name, check for duplicates
    if (name && name.toLowerCase() !== category.name.toLowerCase()) {
      const exists = await Category.findOne({
        name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
        $or: [{ user: req.user.id }, { user: null }],
      });

      if (exists) {
        return res.status(400).json({
          success: false,
          message: 'Category with this name already exists',
        });
      }
      category.name = name;
    }

    if (color) {
      category.color = color;
    }

    await category.save();

    // Audit Log
    await logEvent({
      userId: req.user.id,
      action: 'UPDATE_CATEGORY',
      details: { categoryId: category._id, name: category.name },
      req,
    });

    res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a category
// @route   DELETE /api/categories/:id
// @access  Private
const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, user: req.user.id });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found or you do not have permission to delete it',
      });
    }

    await Category.deleteOne({ _id: req.params.id });

    // Handle orphaned tasks: soft delete all tasks in this category
    const affectedTasks = await Task.updateMany(
      { category: req.params.id, user: req.user.id, isDeleted: false },
      { isDeleted: true }
    );

    // Audit Log
    await logEvent({
      userId: req.user.id,
      action: 'DELETE_CATEGORY',
      details: { categoryId: category._id, name: category.name, affectedTasksCount: affectedTasks.modifiedCount },
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully, associated tasks soft-deleted',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
