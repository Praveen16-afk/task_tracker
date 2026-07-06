const AuditLog = require('../models/AuditLog');

// @desc    Get current user's activity logs
// @route   GET /api/audit/my-logs
// @access  Private
const getMyLogs = async (req, res, next) => {
  try {
    const { page, limit } = req.query;

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 15;
    const skipNum = (pageNum - 1) * limitNum;

    const logs = await AuditLog.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skipNum)
      .limit(limitNum);

    const total = await AuditLog.countDocuments({ user: req.user.id });

    res.status(200).json({
      success: true,
      count: logs.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
      },
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all audit logs (Admin only)
// @route   GET /api/audit/all
// @access  Private/Admin
const getAllLogs = async (req, res, next) => {
  try {
    const { action, userId, search, page, limit } = req.query;

    const query = {};

    if (action) {
      query.action = action;
    }

    if (userId) {
      query.user = userId;
    }

    if (search) {
      query.$or = [
        { action: { $regex: search, $options: 'i' } },
        { 'details.reason': { $regex: search, $options: 'i' } },
        { ipAddress: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skipNum = (pageNum - 1) * limitNum;

    const logs = await AuditLog.find(query)
      .populate('user', 'username email role')
      .sort({ createdAt: -1 })
      .skip(skipNum)
      .limit(limitNum);

    const total = await AuditLog.countDocuments(query);

    res.status(200).json({
      success: true,
      count: logs.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
      },
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyLogs,
  getAllLogs,
};
