const Task = require('../models/Task');
const ReminderService = require('../services/reminderService');
const { logEvent } = require('../services/auditService');

// @desc    Get all tasks with filtering, sorting, searching, and pagination
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const { category, status, priority, due, search, sortBy, order, page, limit } = req.query;

    // Building Query
    const query = { user: req.user.id, isDeleted: false };

    // Filters
    if (category) query.category = category;
    if (status) query.status = status;
    if (priority) query.priority = priority;

    // Due Date filters: 'today', 'overdue', 'week'
    if (due) {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

      if (due === 'today') {
        query.dueDate = { $gte: startOfToday, $lte: endOfToday };
      } else if (due === 'overdue') {
        query.dueDate = { $lt: startOfToday };
        query.status = 'pending';
      } else if (due === 'week') {
        const sevenDaysLater = new Date(startOfToday.getTime() + 7 * 24 * 60 * 60 * 1000);
        query.dueDate = { $gte: startOfToday, $lte: sevenDaysLater };
      }
    }

    // Text search (on title or description)
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    // Sorting
    let sortObj = {};
    const sortField = sortBy || 'dueDate';
    const sortOrder = order === 'desc' ? -1 : 1;

    if (sortField === 'priority') {
      // In JS sorting can map priority weights, in Mongo we might need custom logic or just sorting alphabetically.
      // Let's do alphabetical sorting (high -> low -> medium) or support priority weighting.
      // We will sort priority alphabetically for simplicity, or we can handle it in JS. Let's do simple mongo sort first.
      sortObj.priority = sortOrder;
    } else {
      sortObj[sortField] = sortOrder;
    }

    // Pagination
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const skipNum = (pageNum - 1) * limitNum;

    // Query DB
    const tasks = await Task.find(query)
      .populate('category', 'name color')
      .sort(sortObj)
      .skip(skipNum)
      .limit(limitNum);

    const total = await Task.countDocuments(query);

    res.status(200).json({
      success: true,
      count: tasks.length,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
      },
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id, isDeleted: false }).populate('category', 'name color');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const { title, description, category, dueDate, priority, status } = req.body;

    const task = new Task({
      title,
      description,
      category,
      dueDate,
      priority,
      status: status || 'pending',
      user: req.user.id,
    });

    await task.save();

    // Schedule reminders for the newly created task
    await ReminderService.scheduleRemindersForTask(task);

    // Audit Log
    await logEvent({
      userId: req.user.id,
      action: 'CREATE_TASK',
      details: { taskId: task._id, title: task.title },
      req,
    });

    // Populate category details to return in response
    await task.populate('category', 'name color');

    res.status(201).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    let task = await Task.findOne({ _id: req.params.id, user: req.user.id, isDeleted: false });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const { title, description, category, dueDate, priority, status } = req.body;

    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (category) task.category = category;
    if (dueDate) task.dueDate = dueDate;
    if (priority) task.priority = priority;
    if (status) task.status = status;

    await task.save();

    // Re-schedule reminders after modifications
    await ReminderService.scheduleRemindersForTask(task);

    // Audit Log
    await logEvent({
      userId: req.user.id,
      action: 'UPDATE_TASK',
      details: { taskId: task._id, title: task.title },
      req,
    });

    await task.populate('category', 'name color');

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task (Soft Delete)
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id, isDeleted: false });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    // Soft delete
    task.isDeleted = true;
    await task.save();

    // Remove any unsent reminders
    const Reminder = require('../models/Reminder');
    await Reminder.deleteMany({ task: task._id, isSent: false });

    // Audit Log
    await logEvent({
      userId: req.user.id,
      action: 'DELETE_TASK',
      details: { taskId: task._id, title: task.title },
      req,
    });

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark Task Complete/Pending
// @route   PATCH /api/tasks/:id/toggle-status
// @access  Private
const toggleTaskStatus = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id, isDeleted: false });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    task.status = task.status === 'pending' ? 'completed' : 'pending';
    await task.save();

    // Re-evaluate reminders (remove if completed, add back if pending)
    await ReminderService.scheduleRemindersForTask(task);

    // Audit Log
    await logEvent({
      userId: req.user.id,
      action: 'TOGGLE_TASK_STATUS',
      details: { taskId: task._id, title: task.title, status: task.status },
      req,
    });

    await task.populate('category', 'name color');

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk Operations (Complete, Delete, Category Change)
// @route   POST /api/tasks/bulk
// @access  Private
const bulkOperations = async (req, res, next) => {
  try {
    const { taskIds, operation, targetCategory } = req.body;

    if (!taskIds || !Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'A list of task IDs is required',
      });
    }

    if (!operation || !['complete', 'incomplete', 'delete', 'change_category'].includes(operation)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid operation. Supported: complete, incomplete, delete, change_category',
      });
    }

    let result;

    if (operation === 'complete') {
      result = await Task.updateMany(
        { _id: { $in: taskIds }, user: req.user.id, isDeleted: false },
        { status: 'completed' }
      );
      // Remove pending reminders for these tasks
      const Reminder = require('../models/Reminder');
      await Reminder.deleteMany({ task: { $in: taskIds }, isSent: false });
    } else if (operation === 'incomplete') {
      result = await Task.updateMany(
        { _id: { $in: taskIds }, user: req.user.id, isDeleted: false },
        { status: 'pending' }
      );
      // Reschedule reminders for each task
      const tasks = await Task.find({ _id: { $in: taskIds }, user: req.user.id, isDeleted: false });
      for (const t of tasks) {
        await ReminderService.scheduleRemindersForTask(t);
      }
    } else if (operation === 'delete') {
      result = await Task.updateMany(
        { _id: { $in: taskIds }, user: req.user.id, isDeleted: false },
        { isDeleted: true }
      );
      const Reminder = require('../models/Reminder');
      await Reminder.deleteMany({ task: { $in: taskIds }, isSent: false });
    } else if (operation === 'change_category') {
      if (!targetCategory) {
        return res.status(400).json({
          success: false,
          message: 'targetCategory parameter is required for change_category operation',
        });
      }
      result = await Task.updateMany(
        { _id: { $in: taskIds }, user: req.user.id, isDeleted: false },
        { category: targetCategory }
      );
    }

    // Audit Log
    await logEvent({
      userId: req.user.id,
      action: `BULK_${operation.toUpperCase()}`,
      details: { taskCount: taskIds.length, affectedCount: result.modifiedCount },
      req,
    });

    res.status(200).json({
      success: true,
      message: `Bulk operation '${operation}' executed successfully`,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  toggleTaskStatus,
  bulkOperations,
};
