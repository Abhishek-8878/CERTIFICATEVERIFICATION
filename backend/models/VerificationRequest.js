const mongoose = require("mongoose");

const verificationRequestSchema = new mongoose.Schema({
  certificateId: {
    type: String,
    required: true
  },

  certificateHash: {
    type: String,
    required: true
  },

  verifierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Verifier",
    required: true
  },

  verifierName: {
    type: String,
    default: "Unknown Verifier"
  },

  verifierLocation: {
    type: String,
    default: "Unknown Location"
  },

  verifierEmail: {
    type: String,
    default: "N/A"
  },

  status: {
    type: String,
    enum: ["PENDING", "APPROVED", "REJECTED"],
    default: "PENDING"
  },

  adminMessage: {
    type: String,
    default: ""
  },

  requestedAt: {
    type: Date,
    default: Date.now
  },

  respondedAt: {
    type: Date
  }
});

module.exports = mongoose.models.VerificationRequest || mongoose.model("VerificationRequest", verificationRequestSchema);
