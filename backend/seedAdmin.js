const mongoose = require("mongoose");
const User = require("./models/User");

mongoose.connect("YOUR_MONGO_URI");

async function seed() {
  const exists = await User.findOne({ role: "admin" });

  if (!exists) {
    await User.create({
      username: "admin",
      password: "admin123",
      role: "admin"
    });
    console.log("Admin created");
  } else {
    console.log("Admin already exists");
  }

  process.exit();
}

seed();
