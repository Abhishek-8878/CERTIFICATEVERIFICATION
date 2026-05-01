const mongoose = require("mongoose");

const verifierSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  // ✅ ADDED DETAILS
  ownerName: { type: String, default: "" },
  phone: { type: String, default: "" },
  address: { type: String, default: "" },
  website: { type: String, default: "" },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  password: {
    type: String,
    required: true
  },

  approved: {
    type: Boolean,
    default: false
  },

  status: {
    type: String,
    enum: ["PENDING", "APPROVED", "REJECTED"],
    default: "PENDING"
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Verifier", verifierSchema);
