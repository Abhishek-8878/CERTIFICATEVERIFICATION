const mongoose = require("mongoose");

const collegeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true,
      unique: true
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
      default: "PENDING" // PENDING | APPROVED | REJECTED
    },

    // ✅ HYBRID CERTIFICATE ASSETS
    logo: {
      type: String,
      required: true
      // example: /assets/logos/collegeA.png
    },

    watermark: {
      type: String,
      required: true
      // example: /assets/watermarks/collegeA.png
    },

    themeColor: {
      type: String,
      default: "#1E40AF"
      // example: #1E40AF
    },

    // ✅ ADDED DETAILS
    address: { type: String, default: "" },
    website: { type: String, default: "" },
    summary: { type: String, default: "" }, // ✅ NEW SUMMARY FIELD
    courses: { type: [String], default: [] } // e.g. ["UG", "PG", "SSLC"]
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("College", collegeSchema);
