const Reminder = require('../models/Reminder');
const Task = require('../models/Task');

// @desc    Get all reminders for logged in user
// @route   GET /api/reminders
// @access  Private
const getReminders = async (req, res, next) => {
  try {
    const reminders = await Reminder.find({ user: req.user.id })
      .populate({
        path: 'task',
        match: { isDeleted: false },
        select: 'title dueDate priority status',
      })
      .sort({ remindAt: 1 });

    // Filter out reminders where task was deleted (populated as null)
    const activeReminders = reminders.filter((rem) => rem.task !== null);

    res.status(200).json({
      success: true,
      count: activeReminders.length,
      data: activeReminders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a manual reminder for a task
// @route   POST /api/reminders
// @access  Private
const createReminder = async (req, res, next) => {
  try {
    const { taskId, remindAt } = req.body;

    if (!taskId || !remindAt) {
      return res.status(400).json({
        success: false,
        message: 'taskId and remindAt are required fields',
      });
    }

    // Verify task exists and belongs to user
    const task = await Task.findOne({ _id: taskId, user: req.user.id, isDeleted: false });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found',
      });
    }

    const reminderDate = new Date(remindAt);
    if (isNaN(reminderDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid date/time for the reminder',
      });
    }

    if (reminderDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Reminder time must be in the future',
      });
    }

    const reminder = new Reminder({
      task: taskId,
      user: req.user.id,
      remindAt: reminderDate,
      isSent: false,
    });

    await reminder.save();
    await reminder.populate({ path: 'task', select: 'title dueDate priority status' });

    res.status(201).json({
      success: true,
      data: reminder,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a reminder
// @route   DELETE /api/reminders/:id
// @access  Private
const deleteReminder = async (req, res, next) => {
  try {
    const result = await Reminder.deleteOne({ _id: req.params.id, user: req.user.id });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Reminder not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Reminder deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReminders,
  createReminder,
  deleteReminder,
};
