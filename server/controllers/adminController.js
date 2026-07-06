const User = require('../models/User');
const Task = require('../models/Task');
const Category = require('../models/Category');
const AuditLog = require('../models/AuditLog');
const { logEvent } = require('../services/auditService');

// @desc    Get all users (Admin only)
// @route   GET /api/admin/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  try {
    const { search, role, page, limit } = req.query;

    const query = {};

    if (role) {
      query.role = role;
    }

    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const skipNum = (pageNum - 1) * limitNum;

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skipNum)
      .limit(limitNum);

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      count: users.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
      },
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user details or role (Admin only)
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
const updateUser = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!role || !['student', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid role (student or admin)',
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Prevent changing own role
    if (user._id.toString() === req.user.id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own admin role',
      });
    }

    user.role = role;
    await user.save();

    // Audit Log
    await logEvent({
      userId: req.user.id,
      action: 'ADMIN_UPDATE_USER_ROLE',
      details: { targetUserId: user._id, targetUsername: user.username, newRole: role },
      req,
    });

    res.status(200).json({
      success: true,
      message: 'User role updated successfully',
      data: {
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

// @desc    Delete user (Admin only)
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Prevent self deletion
    if (user._id.toString() === req.user.id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account',
      });
    }

    // Delete user
    await User.deleteOne({ _id: req.params.id });

    // Clean up all associated user data (tasks, categories, preference, notifications)
    await Promise.all([
      Task.deleteMany({ user: req.params.id }),
      Category.deleteMany({ user: req.params.id }),
      require('../models/UserPreference').deleteMany({ user: req.params.id }),
      require('../models/Notification').deleteMany({ user: req.params.id }),
      require('../models/Reminder').deleteMany({ user: req.params.id }),
      AuditLog.deleteMany({ user: req.params.id }),
    ]);

    // Audit Log
    await logEvent({
      userId: req.user.id,
      action: 'ADMIN_DELETE_USER',
      details: { deletedUserId: user._id, deletedUsername: user.username },
      req,
    });

    res.status(200).json({
      success: true,
      message: 'User and all associated data deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get overall system statistics (Admin only)
// @route   GET /api/admin/stats
// @access  Private/Admin
const getSystemStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalTasks,
      totalCategories,
      totalAuditLogs,
    ] = await Promise.all([
      User.countDocuments(),
      Task.countDocuments({ isDeleted: false }),
      Category.countDocuments(),
      AuditLog.countDocuments(),
    ]);

    // Fetch counts of roles
    const studentCount = await User.countDocuments({ role: 'student' });
    const adminCount = await User.countDocuments({ role: 'admin' });

    // Fetch task status counts
    const pendingTasks = await Task.countDocuments({ status: 'pending', isDeleted: false });
    const completedTasks = await Task.countDocuments({ status: 'completed', isDeleted: false });

    // Fetch audit activity overview
    const recentAuditLogs = await AuditLog.find()
      .populate('user', 'username email')
      .sort({ createdAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          students: studentCount,
          admins: adminCount,
        },
        tasks: {
          total: totalTasks,
          pending: pendingTasks,
          completed: completedTasks,
        },
        categories: {
          total: totalCategories,
        },
        auditLogs: {
          total: totalAuditLogs,
          recent: recentAuditLogs,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  updateUser,
  deleteUser,
  getSystemStats,
};
