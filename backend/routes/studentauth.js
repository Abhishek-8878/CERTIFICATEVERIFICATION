const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET || "SECRET_KEY";

const Student = require("../models/Student");

/* ===============================
   STUDENT REGISTRATION
================================ */
router.post("/register", async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      dob,
      department,
      course,
      username,
      password,
      collegeId
    } = req.body;

    if (!collegeId || !fullName || !username || !password || !email) {
      return res.status(400).json({ success: false, message: "Required fields missing" });
    }

    // 1. Check if Username Exists
    const exists = await Student.findOne({ username });
    if (exists) {
      return res.status(400).json({ success: false, message: "Username already exists" });
    }

    // 2. Fetch College for ID Generation
    const College = require("../models/College");
    const college = await College.findById(collegeId);
    if (!college) {
      return res.status(400).json({ success: false, message: "Invalid College Selection" });
    }

    // 3. Generate Student ID (Prefix + "STD" + Number)
    // Example: "Krupanidhi College" -> "KRUP" -> "KRUPSTD1"
    const prefix = college.name.replace(/[^a-zA-Z]/g, "").substring(0, 4).toUpperCase();
    const idPattern = new RegExp(`^${prefix}STD\\d+$`);

    // Find latest student with this pattern
    const latestStudent = await Student.findOne({ studentId: idPattern }).sort({ _id: -1 });

    let nextNum = 1;
    if (latestStudent && latestStudent.studentId) {
      const currentNum = parseInt(latestStudent.studentId.replace(`${prefix}STD`, ""));
      if (!isNaN(currentNum)) nextNum = currentNum + 1;
    }

    const newStudentId = `${prefix}STD${nextNum}`;

    // 4. Create Student
    const hashedPassword = await bcrypt.hash(password, 10);
    const student = new Student({
      studentId: newStudentId, // ✅ Auto-generated
      fullName,
      email,
      phone,
      dob,
      department,
      course,
      username,
      password: hashedPassword,
      collegeId,
      collegeName: college.name,
      approvalStatus: "PENDING"
    });

    await student.save();

    res.json({
      success: true,
      message: `Registration successful! Your Student ID is ${newStudentId}. Please wait for approval.`
    });

  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
});

/* ===============================
   STUDENT LOGIN
================================ */
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const student = await Student.findOne({ username });
    if (!student) {
      return res.json({
        success: false,
        message: "Invalid username or password"
      });
    }

    const match = await bcrypt.compare(password, student.password);
    if (!match) {
      return res.json({
        success: false,
        message: "Invalid username or password"
      });
    }

    // ✅ CHECK APPROVAL STATUS
    if (student.approvalStatus === "PENDING") {
      return res.json({
        success: false,
        message: `Your account is pending approval from ${student.collegeName || "your college"}.`
      });
    }

    if (student.approvalStatus === "REJECTED") {
      return res.json({
        success: false,
        message: "Your account was rejected. Reason: " + (student.rejectionReason || "Contact college.")
      });
    }

    res.json({
      success: true,
      message: "Login successful",
      student: {
        studentId: student.studentId,
        fullName: student.fullName,
        email: student.email,
        department: student.department,
        course: student.course,
        // ✅ NEW FIELDS FOR DASHBOARD
        phone: student.phone,
        dob: student.dob,
        collegeName: student.collegeName,
        approvalStatus: student.approvalStatus
      },
      token: jwt.sign({ studentId: student.studentId, role: "student" }, JWT_SECRET, { expiresIn: "1h" })
    });

  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

module.exports = router;
