const AuditLog = require('../models/AuditLog');

/**
 * Log CRUD operations, logins, logouts, security alerts
 */
const logEvent = async ({ userId, action, details, req }) => {
  try {
    let ipAddress = 'Unknown';
    let userAgent = 'Unknown';

    if (req) {
      ipAddress = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'Unknown';
      userAgent = req.headers['user-agent'] || 'Unknown';
    }

    const logEntry = new AuditLog({
      user: userId || null,
      action,
      details,
      ipAddress,
      userAgent,
    });

    await logEntry.save();
  } catch (error) {
    // Fail silently in terms of API response, but log to console
    console.error(`Audit logging failed: ${error.message}`);
  }
};

module.exports = { logEvent };
