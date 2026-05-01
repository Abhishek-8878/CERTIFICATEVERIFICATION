const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const College = require("../models/College");
const VerificationRequest = require("../models/VerificationRequest");
const Student = require("../models/Student"); // ✅ Import Student

const router = express.Router();
const JWT_SECRET = "SECRET_KEY";

/* =========================
   PUBLIC: GET ALL COLLEGES (For Dropdown)
========================= */
router.get("/all-colleges", async (req, res) => {
  try {
    const colleges = await College.find({ approved: true }, "name _id"); // Only fetch name and ID
    res.json({ success: true, data: colleges });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching colleges" });
  }
});

/* =========================
   PROTECTED: GET MY STUDENTS
========================= */
router.get("/my-students", async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== "college") return res.status(403).json({ error: "Access denied" });

    const students = await Student.find({
      collegeId: decoded.collegeId,
      approvalStatus: "APPROVED" // ✅ Only fetch approved students
    }).lean();

    // ✅ Attach ALL Certificates
    const studentsWithCerts = await Promise.all(students.map(async (s) => {
      const certs = await require("../models/Certificate").find({ studentId: s.studentId }, "certificateId certificateType course yearOfPassing");
      return { ...s, certificates: certs };
    }));

    res.json({ success: true, data: studentsWithCerts });

  } catch (err) {
    console.error("FETCH STUDENTS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/* =========================
   COLLEGE REGISTER (FIXED)
   (NO logo / watermark required yet)
========================= */
router.post("/register", async (req, res) => {
  try {
    console.log("REGISTER BODY:", req.body);

    const { collegeName, email, password, address, website, courses, summary } = req.body;

    // 🔐 Basic validation (courses is optional, but good to have)
    if (!collegeName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "College name, email and password are required"
      });
    }

    // 🔍 Check existing college
    const existingCollege = await College.findOne({ email });
    if (existingCollege) {
      return res.status(400).json({
        success: false,
        message: "College already registered"
      });
    }

    // 🔐 Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 💾 Save college with TEMP defaults AND NEW FIELDS
    const college = new College({
      name: collegeName,
      email,
      password: hashedPassword,
      logo: "default-logo.png",
      watermark: "default-watermark.png",
      themeColor: "#020617",
      approved: false,
      status: "PENDING",
      address: address || "",
      website: website || "",
      summary: summary || "",
      courses: courses || []
    });

    await college.save();

    return res.json({
      success: true,
      message: "College registered successfully. Waiting for admin approval."
    });

  } catch (err) {
    console.error("REGISTER ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

/* =========================
   COLLEGE LOGIN (UNCHANGED)
========================= */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const college = await College.findOne({ email });
    if (!college) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials"
      });
    }

    const match = await bcrypt.compare(password, college.password);
    if (!match) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials"
      });
    }

    const token = jwt.sign(
      { collegeId: college._id, role: "college" },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    return res.json({
      success: true,
      token,
      college: {
        id: college._id,
        name: college.name,
        email: college.email,
        approved: college.approved,
        status: college.status || "PENDING",
        address: college.address,
        website: college.website,
        summary: college.summary,
        courses: college.courses
      }
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

/* =========================
   COLLEGE: VIEW PENDING VERIFICATION REQUESTS
========================= */
/* =========================
   COLLEGE: VIEW PENDING VERIFICATION REQUESTS
========================= */
router.get("/pending-requests", async (req, res) => {
  try {
    const requests = await VerificationRequest.find({ status: "PENDING" }).lean(); // Use .lean() for better performance and modifiable objects

    // Check certificate validity for each request
    const requestsWithValidity = await Promise.all(requests.map(async (req) => {
      const cert = await require("../models/Certificate").findOne({ certificateId: req.certificateId });
      return {
        ...req,
        isCertificateValid: !!cert // True if certificate exists, false otherwise
      };
    }));

    res.json({ success: true, data: requestsWithValidity });
  } catch (err) {
    console.error("PENDING REQUESTS ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch verification requests"
    });
  }
});

/* =========================
   COLLEGE: APPROVE REQUEST
========================= */
router.post("/approve-request/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid ID" });
    const request = await VerificationRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found"
      });
    }

    request.status = "APPROVED";
    request.respondedAt = new Date();
    request.adminMessage = "Approved by college";
    await request.save();

    res.json({
      success: true,
      message: "Verification approved"
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Approval failed"
    });
  }
});

/* =========================
   COLLEGE: REJECT REQUEST
========================= */
router.post("/reject-request/:id", async (req, res) => {
  try {
    const request = await VerificationRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({
        success: false,
        message: "Request not found"
      });
    }

    request.status = "REJECTED";
    request.respondedAt = new Date();
    request.adminMessage = "Rejected by college";
    await request.save();

    res.json({
      success: true,
      message: "Verification rejected"
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Rejection failed"
    });
  }
});

/* =========================
   COLLEGE: GET PENDING STUDENT REGISTRATIONS
========================= */
router.get("/pending-students", async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== "college") return res.status(403).json({ error: "Access denied" });

    const students = await Student.find({
      collegeId: decoded.collegeId,
      approvalStatus: "PENDING"
    });

    res.json({ success: true, data: students });
  } catch (err) {
    console.error("PENDING STUDENTS ERROR:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/* =========================
   COLLEGE: APPROVE STUDENT
========================= */
router.post("/approve-student/:id", async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: "Student not found" });

    student.approvalStatus = "APPROVED";
    await student.save();

    res.json({ success: true, message: "Student approved successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Approval failed" });
  }
});

/* =========================
   COLLEGE: REJECT STUDENT
========================= */
router.post("/reject-student/:id", async (req, res) => {
  try {
    const { reason } = req.body;
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: "Student not found" });

    student.approvalStatus = "REJECTED";
    student.rejectionReason = reason || "Rejected by college";
    await student.save();

    res.json({ success: true, message: "Student rejected" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Rejection failed" });
  }
});

module.exports = router;
