const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true },
  password: String,
  role: {
    type: String,
    enum: ["admin", "student", "verifier","college"]
  },
  approved: { type: Boolean, default: true }
});

module.exports = mongoose.model("User", userSchema);
