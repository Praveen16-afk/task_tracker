const Reminder = require('../models/Reminder');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Task = require('../models/Task');
const UserPreference = require('../models/UserPreference');
const EmailService = require('./emailService');

class ReminderService {
  /**
   * Start the reminder scheduler interval.
   * Runs every 60 seconds to process pending reminders.
   */
  static startScheduler() {
    console.log('Reminder Scheduler Service Initialized...');
    // Run every minute
    this.intervalId = setInterval(async () => {
      await this.processReminders();
      await this.checkOverdueTasks();
    }, 60 * 1000);
  }

  /**
   * Stop the scheduler (useful in tests to prevent open handles)
   */
  static stopScheduler() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      console.log('Reminder Scheduler Service Stopped.');
    }
  }

  /**
   * Process all reminders due for dispatch
   */
  static async processReminders() {
    try {
      const now = new Date();
      // Find all unsent reminders that are due or overdue
      const pendingReminders = await Reminder.find({
        remindAt: { $lte: now },
        isSent: false,
      }).populate('task').populate('user');

      for (const reminder of pendingReminders) {
        // Check if task exists and is not completed/deleted
        if (reminder.task && !reminder.task.isDeleted && reminder.task.status === 'pending') {
          const { user, task } = reminder;

          // Fetch user preferences
          const pref = await UserPreference.findOne({ user: user._id });
          const emailEnabled = pref ? pref.emailNotificationsEnabled : true;
          const browserEnabled = pref ? pref.browserNotificationsEnabled : true;

          const msg = `Reminder: Task "${task.title}" is due on ${new Date(task.dueDate).toLocaleString()}`;

          // Create notification history item
          const newNotif = new Notification({
            user: user._id,
            message: msg,
            type: 'due_date',
            isRead: false,
          });
          await newNotif.save();

          // Dispatch email if enabled
          if (emailEnabled) {
            await EmailService.sendReminderEmail(user, task);
          }
        }

        // Mark reminder as sent regardless, so we don't process it again
        reminder.isSent = true;
        await reminder.save();
      }
    } catch (error) {
      console.error('Error processing reminders:', error.message);
    }
  }

  /**
   * Check for tasks that have recently passed their due date and dispatch overdue notifications
   */
  static async checkOverdueTasks() {
    try {
      const now = new Date();
      // Find pending tasks that have passed their due date
      const overdueTasks = await Task.find({
        dueDate: { $lt: now },
        status: 'pending',
        isDeleted: false,
      }).populate('user');

      for (const task of overdueTasks) {
        // Check if we've already notified the user about this task being overdue
        const message = `ALERT: Task "${task.title}" is OVERDUE!`;
        const alreadyNotified = await Notification.findOne({
          user: task.user._id,
          message: message,
        });

        if (!alreadyNotified) {
          // Create overdue notification
          const newNotif = new Notification({
            user: task.user._id,
            message: message,
            type: 'alert',
            isRead: false,
          });
          await newNotif.save();

          // Fetch preferences
          const pref = await UserPreference.findOne({ user: task.user._id });
          const emailEnabled = pref ? pref.emailNotificationsEnabled : true;

          if (emailEnabled) {
            await EmailService.sendOverdueEmail(task.user, task);
          }
        }
      }
    } catch (error) {
      console.error('Error checking overdue tasks:', error.message);
    }
  }

  /**
   * Create or update reminders for a task
   */
  static async scheduleRemindersForTask(task) {
    try {
      // Clear existing unsent reminders for this task first
      await Reminder.deleteMany({ task: task._id, isSent: false });

      if (task.status === 'completed' || task.isDeleted) {
        return; // Don't schedule reminders for completed or deleted tasks
      }

      const dueDate = new Date(task.dueDate);
      const now = new Date();

      // We will schedule two reminders:
      // 1. One day (24 hours) before due date
      // 2. Three hours before due date

      const remindersToCreate = [];

      const oneDayBefore = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000);
      if (oneDayBefore > now) {
        remindersToCreate.push({
          task: task._id,
          user: task.user,
          remindAt: oneDayBefore,
          isSent: false,
        });
      }

      const threeHoursBefore = new Date(dueDate.getTime() - 3 * 60 * 60 * 1000);
      if (threeHoursBefore > now) {
        remindersToCreate.push({
          task: task._id,
          user: task.user,
          remindAt: threeHoursBefore,
          isSent: false,
        });
      }

      if (remindersToCreate.length > 0) {
        await Reminder.insertMany(remindersToCreate);
      }
    } catch (error) {
      console.error(`Error scheduling reminders for task ${task._id}:`, error.message);
    }
  }
}

module.exports = ReminderService;
