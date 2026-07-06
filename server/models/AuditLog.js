const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null for actions before authentication (e.g. login failures)
    },
    action: {
      type: String,
      required: [true, 'Please specify an audit action'],
      trim: true,
    },
    details: {
      type: mongoose.Schema.Types.Mixed, // Storing objects or text
      required: true,
    },
    ipAddress: {
      type: String,
      default: 'Unknown',
    },
    userAgent: {
      type: String,
      default: 'Unknown',
    },
  },
  {
    timestamps: true, // will automatically add createdAt as timestamp
  }
);

// Indexes for security audit queries
AuditLogSchema.index({ user: 1 });
AuditLogSchema.index({ action: 1 });
AuditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', AuditLogSchema);
