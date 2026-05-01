const router = require("express").Router();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const User = require("../models/User");
const College = require("../models/College");

/* ================= REGISTER ================= */
router.post("/register", async (req, res) => {
  try {
    const { username, password, role, collegeName, email } = req.body;

    if (!password || !role) {
      return res.status(400).json({
        success: false,
        error: "All required fields must be provided"
      });
    }

    // ❌ Prevent admin self-registration
    if (role === "admin") {
      return res.status(403).json({
        success: false,
        error: "Admin registration not allowed"
      });
    }

    // ✅ Verifier REMOVED from auth.js
    const allowedRoles = ["student", "college"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        error: "Invalid role"
      });
    }

    /* ================= COLLEGE REGISTRATION ================= */
    if (role === "college") {
      if (!collegeName || !email) {
        return res.status(400).json({
          success: false,
          error: "College name and email are required"
        });
      }

      const exists = await College.findOne({ email });
      if (exists) {
        return res.status(400).json({
          success: false,
          error: "College already registered"
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      await College.create({
        name: collegeName.trim(),
        email: email.trim(),
        password: hashedPassword,
        approved: false
      });

      return res.json({
        success: true,
        message: "College registered successfully. Waiting for admin approval."
      });
    }

    /* ================= STUDENT REGISTRATION ================= */
    if (!username) {
      return res.status(400).json({
        success: false,
        error: "Username is required"
      });
    }

    const exists = await User.findOne({ username, role: "student" });
    if (exists) {
      return res.status(400).json({
        success: false,
        error: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      username: username.trim(),
      password: hashedPassword,
      role: "student",
      approved: true
    });

    res.json({
      success: true,
      message: "Student registration successful"
    });

  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({
      success: false,
      error: "Server error"
    });
  }
});

/* ================= LOGIN ================= */
router.post("/login", async (req, res) => {
  try {
    const { username, password, role } = req.body;

    /* ================= ADMIN LOGIN (ADDED) ================= */
    if (role === "admin") {
      const admin = await User.findOne({ username, role: "admin" });

      if (!admin) {
        return res.status(401).json({
          success: false,
          error: "Admin not found"
        });
      }

      const match = await bcrypt.compare(password, admin.password);
      if (!match) {
        return res.status(401).json({
          success: false,
          error: "Incorrect password"
        });
      }

      const token = jwt.sign(
        { id: admin._id, role: "admin" },
        process.env.JWT_SECRET || "SECRET_KEY",
        { expiresIn: "1h" }
      );

      return res.json({
        success: true,
        token,
        user: {
          id: admin._id,
          role: "admin"
        }
      });
    }

    // 🔴 BLOCK VERIFIER LOGIN FROM auth.js
    if (role === "verifier") {
      return res.status(400).json({
        success: false,
        error: "Verifier must login via verifier portal"
      });
    }

    if (!username || !password || !role) {
      return res.status(400).json({
        success: false,
        error: "All fields required"
      });
    }

    /* ================= COLLEGE LOGIN ================= */
    if (role === "college") {
      const college = await College.findOne({ email: username });
      if (!college) {
        return res.status(401).json({
          success: false,
          error: "College not found"
        });
      }

      if (!college.approved) {
        return res.status(403).json({
          success: false,
          error: "Waiting for admin approval"
        });
      }

      const match = await bcrypt.compare(password, college.password);
      if (!match) {
        return res.status(401).json({
          success: false,
          error: "Incorrect password"
        });
      }

      const token = jwt.sign(
        { id: college._id, role: "college" },
        process.env.JWT_SECRET || "SECRET_KEY",
        { expiresIn: "1h" }
      );

      return res.json({
        success: true,
        token,
        user: {
          id: college._id,
          name: college.name,
          email: college.email,
          role: "college"
        }
      });
    }

    /* ================= STUDENT LOGIN ================= */
    const user = await User.findOne({ username, role: "student" });
    if (!user) {
      return res.status(401).json({
        success: false,
        error: "User not found"
      });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({
        success: false,
        error: "Incorrect password"
      });
    }

    const token = jwt.sign(
      { id: user._id, role: "student" },
      process.env.JWT_SECRET || "SECRET_KEY",
      { expiresIn: "1h" }
    );

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.username,
        role: "student"
      }
    });

  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({
      success: false,
      error: "Server error"
    });
  }
});

module.exports = router;
