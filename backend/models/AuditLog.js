const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true
      // Examples:
      // COLLEGE_APPROVED
      // COLLEGE_REJECTED
      // VERIFIER_APPROVED
      // VERIFIER_REJECTED
    },

    performedBy: {
      type: String,
      required: true
      // Example: SYSTEM_ADMIN
    },

    target: {
      type: String,
      required: true
      // Example: College Name or Verifier Email
    },

    role: {
      type: String,
      required: true
      // COLLEGE or VERIFIER
    }
  },
  {
    timestamps: true // createdAt & updatedAt
  }
);

module.exports = mongoose.model("AuditLog", auditLogSchema);
