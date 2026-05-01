const express = require("express");
const router = express.Router();

const Certificate = require("../models/Certificate");

// ===============================
// STUDENT: VIEW CERTIFICATE (BY CERTIFICATE ID)
// ===============================
router.get("/view-certificate/:certificateId", async (req, res) => {
  try {
    const { certificateId } = req.params;

    const certificate = await Certificate.findOne({ certificateId });

    if (!certificate) {
      return res.json({
        found: false,
        message: "Certificate not found"
      });
    }

    if (certificate.revoked) {
      return res.json({
        found: true,
        valid: false,
        message: "Certificate is revoked",
        certificate
      });
    }

    return res.json({
      found: true,
      valid: true,
      message: "Certificate is valid",
      certificate
    });

  } catch (err) {
    console.error("STUDENT VIEW ERROR:", err);
    return res.status(500).json({ error: err.message });
  }
});


// ===============================
// ✅ STUDENT: VIEW CERTIFICATE AT LOGIN
// ===============================
router.get("/view-my-certificate/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;

    const certificate = await Certificate.findOne({ studentId });

    if (!certificate) {
      return res.json({
        found: false,
        message: "No certificate issued yet"
      });
    }

    if (certificate.revoked) {
      return res.json({
        found: true,
        valid: false,
        message: "Certificate is revoked",
        certificate
      });
    }

    return res.json({
      found: true,
      valid: true,
      message: "Certificate fetched successfully",
      certificate
    });

  } catch (err) {
    console.error("AUTO VIEW ERROR:", err);
    return res.status(500).json({ error: err.message });
  }
});
const Marksheet = require("../models/Marksheet");

router.get("/marksheets/:studentId", async (req, res) => {
  const marksheets = await Marksheet.find({
    studentId: req.params.studentId
  });

  res.json({ success: true, marksheets });
});

// ✅ NEW: DASHBOARD ROUTE (Fetch All Certificates)
router.get("/dashboard/:studentId", async (req, res) => {
  try {
    const { studentId } = req.params;
    const certificates = await Certificate.find({ studentId }).sort({ createdAt: -1 });

    res.json({
      success: true,
      certificates
    });
  } catch (err) {
    console.error("DASHBOARD ERROR:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
