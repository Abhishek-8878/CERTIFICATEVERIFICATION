const mongoose = require("mongoose");

const certificateSchema = new mongoose.Schema(
  {
    certificateId: {
      type: String,
      required: true,
      unique: true
    },

    studentName: {
      type: String,
      required: true
    },

    studentId: {
      type: String,
      required: true
    },

    course: {
      type: String,
      required: true
    },

    certificateType: {
      type: String, // "10TH" | "UG" | "PG"
      required: true
    },

    // ✅ YEAR OF PASSING
    yearOfPassing: {
      type: Number,
      required: true,
      min: 1950,
      max: new Date().getFullYear() + 1
    },

    // ✅ ACADEMIC YEAR (Duration)
    academicYear: {
      type: String,
      required: true // e.g. "2021-2024"
    },

    issuedByCollege: {
      type: String,
      required: true
    },

    // ⭐ NEW FIELD — COLLEGE TEMPLATE
    templateImage: {
      type: String,
      default: "html-template"
    },


    certificateHash: {
      type: String,
      required: true
    },

    qrCode: {
      type: String
    },

    revoked: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Certificate", certificateSchema);
