const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  studentId: {
    type: String,
    unique: true,
    required: true
  },

  fullName: {
    type: String,
    required: true
  },

  email: {
    type: String,
    required: true
  },

  phone: {
    type: String,
    required: true
  },

  dob: {
    type: String
  },

  department: {
    type: String
  },

  course: {
    type: String
  },

  username: {
    type: String,
    unique: true,
    required: true
  },

  password: {
    type: String,
    required: true
  },

  // ✅ LINK TO COLLEGE
  collegeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'College'
  },
  collegeName: {
    type: String
  },

  // ✅ APPROVAL STATUS
  approvalStatus: {
    type: String,
    enum: ["PENDING", "APPROVED", "REJECTED"], // Removed "pending", "approved", "rejected" duplicates
    default: "PENDING"
  },
  rejectionReason: {
    type: String,
    default: ""
  }

}, { timestamps: true });

module.exports = mongoose.model("Student", studentSchema);
