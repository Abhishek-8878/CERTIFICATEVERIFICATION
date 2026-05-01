const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const nodeCrypto = require("crypto");
const { contract, getContractRW } = require("../blockchain/contract");
const { generateCertificateHash } = require("../utils/hashHelper");
const { sendEmail } = require("../utils/emailService");
const Student = require("../models/Student");
const Certificate = require("../models/Certificate");
const Marksheet = require("../models/Marksheet");
const College = require("../models/College");
const Verifier = require("../models/Verifier");
const AuditLog = require("../models/AuditLog");

/* =========================
   ADMIN: GET PENDING COLLEGES
========================= */
router.get("/pending-colleges", async (req, res) => {
  try {
    const colleges = await College.find({
      $or: [{ status: "PENDING" }, { approved: false }]
    }).select("-password");

    res.json({ success: true, data: colleges });
  } catch {
    res.status(500).json({ error: "Failed to fetch pending colleges" });
  }
});

/* =========================
   ADMIN: APPROVE COLLEGE
========================= */
router.post("/approve-college/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid ID" });
    const college = await College.findById(req.params.id);
    if (!college) return res.status(404).json({ error: "College not found" });

    college.approved = true;
    college.status = "APPROVED";
    await college.save();

    await AuditLog.create({
      action: "COLLEGE_APPROVED",
      performedBy: "SYSTEM_ADMIN",
      target: college.name,
      role: "COLLEGE"
    });

    res.json({ success: true, message: "College approved successfully" });
  } catch {
    res.status(500).json({ error: "Failed to approve college" });
  }
});

/* =========================
   ADMIN: REJECT COLLEGE
========================= */
router.post("/reject-college/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid ID" });
    const college = await College.findById(req.params.id);
    if (!college) return res.status(404).json({ error: "College not found" });

    college.approved = false;
    college.status = "REJECTED";
    await college.save();

    await AuditLog.create({
      action: "COLLEGE_REJECTED",
      performedBy: "SYSTEM_ADMIN",
      target: college.name,
      role: "COLLEGE"
    });

    res.json({ success: true, message: "College rejected successfully" });
  } catch {
    res.status(500).json({ error: "Failed to reject college" });
  }
});

/* =========================
   ADMIN: GET PENDING VERIFIERS
========================= */
router.get("/pending-verifiers", async (req, res) => {
  try {
    const verifiers = await Verifier.find({
      $or: [{ status: "PENDING" }, { approved: false }]
    }).select("-password");

    res.json({ success: true, data: verifiers });
  } catch {
    res.status(500).json({ error: "Failed to fetch pending verifiers" });
  }
});

/* =========================
   ADMIN: APPROVE VERIFIER
========================= */
router.post("/approve-verifier/:id", async (req, res) => {
  try {
    const verifier = await Verifier.findById(req.params.id);
    if (!verifier) return res.status(404).json({ error: "Verifier not found" });

    verifier.approved = true;
    verifier.status = "APPROVED";
    await verifier.save();

    await AuditLog.create({
      action: "VERIFIER_APPROVED",
      performedBy: "SYSTEM_ADMIN",
      target: verifier.name,
      role: "VERIFIER"
    });

    res.json({ success: true, message: "Verifier approved successfully" });
  } catch {
    res.status(500).json({ error: "Failed to approve verifier" });
  }
});

/* =========================
   ADMIN: REJECT VERIFIER
========================= */
router.post("/reject-verifier/:id", async (req, res) => {
  try {
    const verifier = await Verifier.findById(req.params.id);
    if (!verifier) return res.status(404).json({ error: "Verifier not found" });

    verifier.approved = false;
    verifier.status = "REJECTED";
    await verifier.save();

    await AuditLog.create({
      action: "VERIFIER_REJECTED",
      performedBy: "SYSTEM_ADMIN",
      target: verifier.name,
      role: "VERIFIER"
    });

    res.json({ success: true, message: "Verifier rejected successfully" });
  } catch {
    res.status(500).json({ error: "Failed to reject verifier" });
  }
});

/* =========================
   ADMIN: GET AUDIT LOGS
========================= */
router.get("/audit-logs", async (req, res) => {
  console.log("📥 RECEIVED REQUEST: GET /admin/audit-logs");
  try {
    console.log("🔍 FETCHING LOGS FROM DB...");
    const logs = await AuditLog.find().sort({ createdAt: -1 });
    console.log(`✅ FOUND ${logs.length} LOGS`);
    res.json({ success: true, data: logs });
  } catch (err) {
    console.error("❌ ERROR FETCHING AUDIT LOGS:", err);
    res.status(500).json({ success: false, message: "Failed to fetch audit logs" });
  }
});

/* =========================
   COLLEGE: UPLOAD MARKSHEET
========================= */
router.post("/upload-marksheet", async (req, res) => {
  try {
    const { studentId, course, subjects } = req.body;

    const student = await Student.findOne({ studentId });
    if (!student) {
      return res.status(400).json({
        success: false,
        message: "Invalid Student ID"
      });
    }

    const marksheet = await Marksheet.create({
      studentId,
      course,
      subjects,
      total: subjects.reduce((sum, s) => sum + Number(s.marks || 0), 0),
      percentage: ((subjects.reduce((sum, s) => sum + Number(s.marks || 0), 0) / (subjects.length * 100)) * 100).toFixed(2) + "%"
    });

    res.json({ success: true, message: "Marksheet uploaded successfully", marksheet });
  } catch {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/* =========================
   ADMIN: ISSUE CERTIFICATE
========================= */
router.post("/issue-certificate", async (req, res) => {
  try {
    const {
      certificateId,
      studentId,
      course,
      certificateType,
      issuedByCollege,
      yearOfPassing,
      collegeId
    } = req.body;

    if (!certificateId || !studentId || !course || !certificateType || !issuedByCollege || !yearOfPassing || !collegeId) {
      return res.status(400).json({ success: false, message: "All fields required" });
    }

    const student = await Student.findOne({ studentId });
    if (!student) return res.status(400).json({ success: false, message: "Student not found" });

    const certificateHash = generateCertificateHash({
      certificateId,
      studentId,
      studentName: student.fullName,
      course,
      yearOfPassing,
      issuedByCollege: issuedByCollege || "SYSTEM_ADMIN"
    });

    const cert = new Certificate({
      certificateId,
      studentName: student.fullName,
      studentId,
      course,
      issuedByCollege,
      certificateType,
      yearOfPassing,
      certificateHash
    });

    await cert.save();

    // Blockchain sync
    try {
      const contractRW = await getContractRW();
      const tx = await contractRW.issueCertificate(certificateId, "0x" + certificateHash);
      if (tx && tx.wait) await tx.wait();
    } catch (bcErr) {
      console.error("Blockchain sync failed:", bcErr.message);
    }

    await AuditLog.create({
      action: "CERTIFICATE_ISSUED",
      performedBy: "SYSTEM_ADMIN",
      target: `${student.fullName} (${certificateType})`,
      role: "STUDENT"
    });

    // 📧 SEND EMAIL TO STUDENT
    if (student.email) {
      const emailSubject = "🎉 Congratulations! Your Certificate is Ready";
      const emailBody = `
        <h2>Hi ${student.fullName},</h2>
        <p>Your <strong>${certificateType}</strong> certificate for <strong>${course}</strong> has been successfully issued on the Blockchain.</p>
        <p><strong>Certificate ID:</strong> ${certificateId}</p>
        <p>You can view and verify it on your dashboard.</p>
        <br>
        <p>Best Regards,</p>
        <p>Blockchain Certification Team</p>
      `;
      await sendEmail(student.email, emailSubject, emailBody);
    }

    res.json({ success: true, message: "Certificate issued", certificate: cert });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/* =========================
   ADMIN: REVOKE CERTIFICATE
========================= */
router.post("/revoke-certificate/:certificateId", async (req, res) => {
  try {
    // 🔍 Revoke on Blockchain
    // 🔍 Revoke on Blockchain
    try {
      // FORCE FRESH CONNECT
      const { ethers } = require("ethers");
      const provider = new ethers.JsonRpcProvider("http://127.0.0.1:7545");
      const signer = await provider.getSigner();

      const abiPath = require("path").resolve(__dirname, "../blockchain/CertificateABI.json");
      const abi = require(abiPath);
      const contractAddress = "0xE03052C48bb352a3855b5389b859239dA299190d"; // HARDCODED LATEST

      console.log("🔄 Connecting to contract at:", contractAddress);

      const contractRW = new ethers.Contract(contractAddress, abi, signer);

      // DEBUG: Log methods
      console.log("📋 Contract Methods:", Object.keys(contractRW.functions || {}));

      if (typeof contractRW.revokeCertificate !== 'function') {
        throw new Error("revokeCertificate function NOT found on contract interface!");
      }

      const tx = await contractRW.revokeCertificate(req.params.certificateId);
      console.log("⏳ Transaction sent:", tx.hash);
      if (tx && tx.wait) await tx.wait();
      console.log(`✅ Revoked ${req.params.certificateId} on Blockchain`);
    } catch (bcErr) {
      console.error("Blockchain revoke failed:", bcErr);
      return res.status(500).json({ message: "Blockchain revocation failed: " + bcErr.message });
    }

    // ✅ Update DB
    const cert = await Certificate.findOne({ certificateId: req.params.certificateId });
    if (!cert) return res.status(404).json({ message: "Not found" });

    cert.revoked = true;
    await cert.save();

    await AuditLog.create({
      action: "CERTIFICATE_REVOKED",
      performedBy: "SYSTEM_ADMIN",
      target: cert.studentName,
      role: "STUDENT"
    });

    // 📧 SEND REVOCATION EMAIL
    const student = await Student.findOne({ studentId: cert.studentId });
    if (student && student.email) {
      const emailSubject = "⚠️ IMPORTANT: Certificate Revoked";
      const emailBody = `
        <h2>Hello ${student.fullName},</h2>
        <p>We are writing to inform you that your certificate (ID: <strong>${req.params.certificateId}</strong>) has been <strong>REVOKED</strong> by the administration.</p>
        <p>If you believe this is an error, please contact your college administrator immediately.</p>
        <br>
        <p>Regards,</p>
        <p>Admin Team</p>
      `;
      await sendEmail(student.email, emailSubject, emailBody);
    }

    res.json({ success: true, message: "Revoked Successfully" });
  } catch {
    res.status(500).json({ message: "Failed" });
  }
});

/* =========================
   ADMIN: GET ISSUED CERTIFICATES
========================= */
router.get("/issued-certificates", async (req, res) => {
  try {
    const certificates = await Certificate.find().sort({ createdAt: -1 });
    res.json({ success: true, data: certificates });
  } catch {
    res.status(500).json({ error: "Failed to fetch issued certificates" });
  }
});

module.exports = router;
