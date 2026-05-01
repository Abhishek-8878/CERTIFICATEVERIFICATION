const mongoose = require("mongoose");

const marksheetSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true
  },

  level: {
    type: String, // "10TH" | "UG" | "PG"
    required: true
  },

  institution: String,
  boardOrUniversity: String,
  year: String,
  percentage: String,
  cgpa: String,

  subjects: [
    {
      name: String,
      marks: String
    }
  ]

}, { timestamps: true });

module.exports = mongoose.model("Marksheet", marksheetSchema);
