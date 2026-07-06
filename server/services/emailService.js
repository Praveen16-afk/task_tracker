const fs = require('fs');
const path = require('path');

/**
 * Mock Email Service to simulate email dispatch.
 * Logs output to console and to a local log file inside the logs directory for verification.
 */
class EmailService {
  static async sendEmail({ to, subject, body }) {
    const emailLog = `
========================================
MOCK EMAIL SENT
Timestamp: ${new Date().toISOString()}
To: ${to}
Subject: ${subject}
Message Body:
----------------------------------------
${body}
========================================
`;

    // Print to console in dev mode
    if (process.env.NODE_ENV !== 'test') {
      console.log(emailLog);
    }

    try {
      const logDir = path.join(__dirname, '../../logs');
      if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir, { recursive: true });
      }
      fs.appendFileSync(path.join(logDir, 'mock_emails.log'), emailLog);
    } catch (err) {
      console.error('Failed to log mock email to file:', err.message);
    }

    return {
      success: true,
      messageId: `mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
  }

  static async sendReminderEmail(user, task) {
    const subject = `Reminder: Assignment/Task "${task.title}" is due soon!`;
    const body = `Hi ${user.username},

This is a reminder that your task "${task.title}" is due on ${new Date(task.dueDate).toLocaleString()}.
Priority: ${task.priority.toUpperCase()}
Status: ${task.status.toUpperCase()}

Please log in to your Student Task Tracker to view details or mark it as complete.

Best regards,
Student Productivity Team`;

    return this.sendEmail({ to: user.email, subject, body });
  }

  static async sendOverdueEmail(user, task) {
    const subject = `ALERT: Task "${task.title}" is OVERDUE!`;
    const body = `Hi ${user.username},

The following task is now OVERDUE:
Task: "${task.title}"
Due Date: ${new Date(task.dueDate).toLocaleString()}
Priority: ${task.priority.toUpperCase()}

Please address this task as soon as possible.

Best regards,
Student Productivity Team`;

    return this.sendEmail({ to: user.email, subject, body });
  }
}

module.exports = EmailService;
