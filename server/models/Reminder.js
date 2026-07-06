const mongoose = require('mongoose');

const ReminderSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: [true, 'Please associate a task'],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please associate a user'],
    },
    remindAt: {
      type: Date,
      required: [true, 'Please specify the reminder timestamp'],
    },
    isSent: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for scheduling
ReminderSchema.index({ remindAt: 1, isSent: 1 });
ReminderSchema.index({ user: 1 });

module.exports = mongoose.model('Reminder', ReminderSchema);
