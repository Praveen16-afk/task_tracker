const Task = require('../models/Task');
const Category = require('../models/Category');
const mongoose = require('mongoose');

// @desc    Get dashboard metrics (counts for due today, next 7 days, overdue, and overall stats)
// @route   GET /api/analytics/dashboard
// @access  Private
const getDashboardStats = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const sevenDaysLater = new Date(startOfToday.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Fetch counts in parallel
    const [
      totalTasks,
      pendingTasks,
      completedTasks,
      dueToday,
      dueNext7Days,
      overdue,
    ] = await Promise.all([
      Task.countDocuments({ user: userId, isDeleted: false }),
      Task.countDocuments({ user: userId, status: 'pending', isDeleted: false }),
      Task.countDocuments({ user: userId, status: 'completed', isDeleted: false }),
      Task.countDocuments({
        user: userId,
        isDeleted: false,
        dueDate: { $gte: startOfToday, $lte: endOfToday },
      }),
      Task.countDocuments({
        user: userId,
        isDeleted: false,
        dueDate: { $gte: startOfToday, $lte: sevenDaysLater },
      }),
      Task.countDocuments({
        user: userId,
        status: 'pending',
        isDeleted: false,
        dueDate: { $lt: startOfToday },
      }),
    ]);

    // Fetch upcoming deadlines (e.g. next 5 tasks)
    const upcomingDeadlines = await Task.find({
      user: userId,
      status: 'pending',
      isDeleted: false,
    })
      .populate('category', 'name color')
      .sort({ dueDate: 1 })
      .limit(5);

    // Fetch category breakdown (for the Category Focus widget)
    const categoryBreakdown = await Task.aggregate([
      { $match: { user: userId, isDeleted: false } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'categoryDetails',
        },
      },
      { $unwind: '$categoryDetails' },
      {
        $project: {
          _id: 1,
          name: '$categoryDetails.name',
          color: '$categoryDetails.color',
          count: 1,
          completed: 1,
          percentage: {
            $multiply: [
              { $divide: ['$count', { $literal: totalTasks || 1 }] },
              100,
            ],
          },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        summary: {
          totalTasks,
          pendingTasks,
          completedTasks,
          dueToday,
          dueNext7Days,
          overdue,
        },
        upcomingDeadlines,
        categoryFocus: categoryBreakdown,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed weekly report
// @route   GET /api/analytics/weekly
// @access  Private
const getWeeklyReport = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const now = new Date();
    const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);

    // Aggregate completed tasks grouped by day of the week
    const report = await Task.aggregate([
      {
        $match: {
          user: userId,
          status: 'completed',
          isDeleted: false,
          updatedAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dayOfWeek: '$updatedAt' }, // 1 (Sunday) to 7 (Saturday)
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Map Mongo day numbers to day names
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const formattedData = dayNames.map((name, index) => {
      // dayOfWeek index is 1-based (1 = Sunday)
      const dayData = report.find((item) => item._id === index + 1);
      return {
        day: name,
        completedCount: dayData ? dayData.count : 0,
      };
    });

    res.status(200).json({
      success: true,
      data: formattedData,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed monthly report
// @route   GET /api/analytics/monthly
// @access  Private
const getMonthlyReport = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);

    // Aggregate tasks grouped by week of the year
    const report = await Task.aggregate([
      {
        $match: {
          user: userId,
          status: 'completed',
          isDeleted: false,
          updatedAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: { $week: '$updatedAt' }, // Week of the year
          count: { $sum: 1 },
          startDate: { $min: '$updatedAt' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const formattedData = report.map((item, index) => {
      const date = new Date(item.startDate);
      return {
        week: `Week ${index + 1} (circa ${date.toLocaleDateString()})`,
        completedCount: item.count,
      };
    });

    res.status(200).json({
      success: true,
      data: formattedData,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getWeeklyReport,
  getMonthlyReport,
};
