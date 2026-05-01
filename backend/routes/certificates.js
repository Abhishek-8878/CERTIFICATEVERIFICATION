const express = require("express");
const jwt = require("jsonwebtoken");
const nodeCrypto = require("crypto");
const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode");
const { getContractRW } = require("../blockchain/contract");
const { generateCertificateHash } = require("../utils/hashHelper");


const Certificate = require("../models/Certificate");
const College = require("../models/College");
const Student = require("../models/Student"); // ✅ Import Student
const { sendEmail } = require("../utils/emailService"); // ✅ Import Email Service

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "SECRET_KEY";

/* =========================
   AUTH MIDDLEWARE
========================= */
function auth(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  try {
    const token = header.split(" ")[1];
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    console.error("JWT ERROR:", err);
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

/* =========================
   ISSUE CERTIFICATE (COLLEGE)
   FIX-2 ONLY: REAL ERROR LOGGING
========================= */
router.post("/issue", auth, async (req, res) => {
  try {
    console.log("REQ.USER:", req.user);
    console.log("ISSUE BODY:", req.body);

    if (req.user.role !== "college") {
      return res.status(403).json({
        error: "Only colleges can issue certificates"
      });
    }

    let {
      certificateId,
      studentName,
      studentId,
      course,
      yearOfPassing,
      issuedByCollege,
      certificateType // ✅ Destructure certificateType too since we use it below
    } = req.body;

    // ✅ AUTO-INCREMENT ID LOGIC (If missing)
    if (!certificateId) {
      const lastCert = await Certificate.findOne({ certificateId: /^C\d+$/ }).sort({ createdAt: -1 });
      if (lastCert) {
        const lastNum = parseInt(lastCert.certificateId.substring(1));
        certificateId = `C${lastNum + 1}`;
      } else {
        certificateId = "C1";
      }
      console.log(`🤖 Auto-generated Certificate ID: ${certificateId}`);
    }

    if (
      !certificateId ||
      !studentName ||
      !studentId ||
      !course ||
      !yearOfPassing ||
      !issuedByCollege
    ) {
      return res.status(400).json({
        error: "All certificate fields are required"
      });
    }

    const college = await College.findById(req.user.collegeId);

    if (!college) {
      return res.status(404).json({ error: "College not found" });
    }

    if (!college.approved) {
      return res.status(403).json({
        error: "College not approved by admin"
      });
    }

    // ✅ FORCE AUTHORITATIVE COLLEGE NAME
    issuedByCollege = college.name;

    const existing = await Certificate.findOne({ certificateId });
    if (existing) {
      return res.status(400).json({
        error: "Certificate already exists"
      });
    }

    // ✅ CALCULATE ACADEMIC YEAR (Duration)
    let duration = parseInt(req.body.duration);

    // Fallback if not provided (shouldn't happen with updated frontend)
    if (!duration) {
      duration = 3; // Default UG
      if (req.body.certificateType === "PG") duration = 2;
      if (req.body.certificateType === "SSLC") duration = 1;
    }

    const startYear = yearOfPassing - duration;
    const academicYear = `${startYear}-${yearOfPassing}`;

    const certificateHash = generateCertificateHash({
      certificateId,
      studentId,
      studentName,
      course,
      yearOfPassing,
      issuedByCollege,
      academicYear // ✅ Include in Hash
    });

    const certificate = new Certificate({
      certificateId,
      studentName,
      studentId,
      course,
      yearOfPassing,
      academicYear, // ✅ Save to DB
      issuedByCollege, // ✅ Uses the forced name

      certificateType: req.body.certificateType || "UG",
      certificateHash,
      issuedAt: new Date(),
      revoked: false
    });

    await certificate.save();

    // ⛓️ BLOCKCHAIN ISSUANCE
    try {
      console.log(`🔗 Issuing certificate ${certificateId} to blockchain...`);
      const contractRW = await getContractRW(); // ✅ Get Signer Contract
      const tx = await contractRW.issueCertificate(
        certificateId,
        "0x" + certificateHash
      );
      if (tx && tx.wait) await tx.wait();
      console.log("✅ Blockchain record created");
    } catch (bcErr) {
      console.error("❌ Blockchain Issuance Failed:", bcErr.message);
    }

    // ✅ ADD TO AUDIT LOG
    const AuditLog = require("../models/AuditLog");
    await AuditLog.create({
      action: "CERTIFICATE_ISSUED",
      performedBy: college.name,
      target: studentName,
      role: "COLLEGE"
    });

    // 📧 SEND EMAIL TO STUDENT
    try {
      const studentData = await Student.findOne({ studentId });
      if (studentData && studentData.email) {
        const emailSubject = "🎉 Congratulations! Your Certificate is Ready";
        const emailBody = `
          <h2>Hi ${studentName},</h2>
          <p>Your <strong>${req.body.certificateType || "Certificate"}</strong> for <strong>${course}</strong> has been successfully issued on the Blockchain by <strong>${issuedByCollege}</strong>.</p>
          <p><strong>Certificate ID:</strong> ${certificateId}</p>
          <p>You can view and verify it on your dashboard.</p>
          <br>
          <p>Best Regards,</p>
          <p>${issuedByCollege}</p>
        `;
        await sendEmail(studentData.email, emailSubject, emailBody);
      }
    } catch (emailErr) {
      console.error("⚠️ Failed to send email:", emailErr.message);
      // Don't fail the request if email fails
    }

    return res.json({
      success: true,
      message: "Certificate issued successfully",
      certificate
    });

  } catch (err) {
    /* =========================
       FIX-2: SHOW REAL ERROR
    ========================= */
    console.error("ISSUE CERT ERROR FULL:", err);

    return res.status(500).json({
      error: err.message   // 🔥 THIS IS FIX-2
    });
  }
});

/* =========================
   VERIFY CERTIFICATE (PUBLIC)
========================= */
router.post("/verify", async (req, res) => {
  const { certificateId } = req.body;

  const certificate = await Certificate.findOne({ certificateId });

  if (!certificate) {
    return res.json({
      valid: false,
      reason: "Certificate not found"
    });
  }

  if (certificate.revoked) {
    return res.json({
      valid: false,
      reason: "Certificate revoked"
    });
  }

  res.json({
    valid: true,
    certificate
  });
});

/* =========================
   VIEW CERTIFICATE (HTML RENDER)
========================= */
router.get("/view/:certificateId", async (req, res) => {
  try {
    const certificate = await Certificate.findOne({
      certificateId: req.params.certificateId
    });

    if (!certificate) {
      return res.status(404).send("Certificate not found");
    }

    /* =========================
       TEMPLATE SELECTION
    ========================= */
    let templateFile = "certificate-ug.html";

    if (certificate.certificateType === "PG") {
      templateFile = "certificate-pg.html";
    } else if (certificate.certificateType === "SSLC") {
      templateFile = "certificate-sslc.html";
    }

    const templatePath = path.join(__dirname, "../views", templateFile);
    let html = fs.readFileSync(templatePath, "utf8");

    /* =========================
       QR CODE GENERATION
    ========================= */
    const verifyUrl = `http://localhost:4000/certificates/view/${certificate.certificateId}`;
    const qrCode = await QRCode.toDataURL(verifyUrl);

    /* =========================
       DATA INJECTION
    ========================= */
    html = html
      .replace(/{{studentName}}/g, certificate.studentName)
      .replace(/{{course}}/g, certificate.course)
      .replace(/{{yearOfPassing}}/g, certificate.yearOfPassing)
      .replace(/{{certificateId}}/g, certificate.certificateId)
      .replace(/{{issuedByCollege}}/g, certificate.issuedByCollege)
      .replace(/{{qrCode}}/g, qrCode);

    res.send(html);

  } catch (err) {
    console.error("VIEW CERT ERROR:", err);
    res.status(500).send("Failed to render certificate");
  }
});


module.exports = router;
