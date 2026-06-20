require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("./models/User");

mongoose.connect(process.env.MONGO_URI);

async function seed() {
  const exists = await User.findOne({ role: "admin" });

  if (!exists) {
    const hashedPassword = await bcrypt.hash("admin123", 10);
    await User.create({
      username: "admin",
      password: hashedPassword,
      role: "admin"
    });
    console.log("Admin created");
  } else {
    // If admin already exists but password is plain text, let's update it to be hashed
    const hashedPassword = await bcrypt.hash("admin123", 10);
    await User.updateOne({ role: "admin" }, { password: hashedPassword });
    console.log("Admin password updated / hashed successfully");
  }

  process.exit();
}

seed();
