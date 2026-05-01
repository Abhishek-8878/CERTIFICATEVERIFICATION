const express = require("express");
const router = express.Router();
const nodeCrypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken"); // ✅ Import jsonwebtoken

const JWT_SECRET = process.env.JWT_SECRET || "SECRET_KEY"; // ✅ Define Secret

const Verifier = require("../models/Verifier");
const Certificate = require("../models/Certificate");
const VerificationRequest = require("../models/VerificationRequest");
const { contract } = require("../blockchain/contract"); // ✅ View-Only
const { generateCertificateHash } = require("../utils/hashHelper");

// ✅ Auth Middleware for Verifier
const authVerifier = (req, res, next) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Access denied. No token provided." });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== "verifier") return res.status(403).json({ error: "Access denied. Not a verifier." });
    req.verifierId = decoded.verifierId;
    next();
  } catch (ex) {
    res.status(401).json({ error: "Invalid token." });
  }
};

// =======================================
// VERIFIER REGISTER
// =======================================
router.post("/register", async (req, res) => {
  try {
    console.log("VERIFIER REGISTER BODY:", req.body); // ✅ DEBUG LOG
    const { name, email, password, ownerName, phone, address, website } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    const exists = await Verifier.findOne({ email });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: "Verifier already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const verifier = new Verifier({
      name,                 // company / organization name
      email,
      password: hashedPassword,
      approved: false,
      status: "PENDING",
      ownerName: ownerName || "",
      phone: phone || "",
      address: address || "",
      website: website || ""
    });

    await verifier.save();

    res.json({
      success: true,
      message: "Verifier registration sent for admin approval"
    });

  } catch (err) {
    console.error("VERIFIER REGISTER ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// =======================================
// VERIFIER LOGIN
// =======================================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const verifier = await Verifier.findOne({ email });
    if (!verifier) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials"
      });
    }

    if (!verifier.approved || verifier.status !== "APPROVED") {
      return res.status(403).json({
        success: false,
        message: "Verifier not approved by admin"
      });
    }

    const match = await bcrypt.compare(password, verifier.password);
    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials"
      });
    }

    // ✅ IMPORTANT: send company identity to frontend
    res.json({
      success: true,
      verifier: {
        id: verifier._id,
        name: verifier.name,     // company name
        email: verifier.email,
        address: verifier.address || "",
        phone: verifier.phone || "",
        website: verifier.website || "",
        status: verifier.status || "PENDING",
        ownerName: verifier.ownerName || ""
      },
      token: jwt.sign({ verifierId: verifier._id, role: "verifier" }, JWT_SECRET, { expiresIn: "1h" }) // ✅ Real JWT
    });

  } catch (err) {
    console.error("VERIFIER LOGIN ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// =======================================
// GET VERIFIER PROFILE (/me)
// =======================================
router.get("/me", authVerifier, async (req, res) => {
  try {
    const verifier = await Verifier.findById(req.verifierId).select("-password");
    if (!verifier) return res.status(404).json({ success: false, message: "Verifier not found" });

    res.json({ success: true, verifier });
  } catch (err) {
    console.error("VERIFIER ME ERROR:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// =======================================
// REQUEST COLLEGE VERIFICATION (WITH COMPANY INFO)
// =======================================
router.post("/request-verification", async (req, res) => {
  try {
    const { certificateId, verifierId } = req.body;

    if (!certificateId || !verifierId) {
      return res.status(400).json({
        success: false,
        message: "certificateId and verifierId are required"
      });
    }

    // 1️⃣ Fetch verifier (company)
    const verifier = await Verifier.findById(verifierId);
    if (!verifier) {
      return res.status(404).json({
        success: false,
        message: "Verifier not found"
      });
    }

    // 2️⃣ Fetch certificate
    const certificate = await Certificate.findOne({ certificateId });
    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found"
      });
    }

    // 3️⃣ Create verification request WITH COMPANY DETAILS
    const request = await VerificationRequest.create({
      certificateId: certificate.certificateId,
      certificateHash: certificate.certificateHash,

      verifierId: verifier._id,
      verifierName: verifier.name,      // ✅ company name
      verifierLocation: verifier.location || verifier.address || "Location N/A", // ✅ company location
      verifierEmail: verifier.email     // ✅ company email
    });

    res.json({
      success: true,
      message: "Verification request sent to college",
      requestId: request._id
    });

  } catch (err) {
    console.error("REQUEST VERIFICATION ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
});

// =======================================
// VERIFY CERTIFICATE (FINAL)
// =======================================
router.post("/verify-certificate", async (req, res) => {
  try {
    const { certificateId } = req.body;

    if (!certificateId) {
      return res.status(400).json({
        error: "certificateId is required"
      });
    }

    const certificate = await Certificate.findOne({ certificateId });
    if (!certificate) {
      return res.json({ valid: false, reason: "Certificate not found" });
    }

    if (certificate.revoked) {
      return res.json({ valid: false, reason: "Certificate is revoked" });
    }

    const regeneratedHash = generateCertificateHash(certificate);

    const debugMsg = `🔍 Verification Debug for ${certificateId}:
   - Regenerated: ${regeneratedHash}
   - Stored:     ${certificate.certificateHash}
   - Data:       ${JSON.stringify({
      id: certificate.certificateId,
      sid: certificate.studentId,
      name: certificate.studentName,
      course: certificate.course,
      year: certificate.yearOfPassing,
      college: certificate.issuedByCollege
    })}
`;
    console.log(debugMsg);
    // require("fs").appendFileSync("verification_debug.log", debugMsg + "\n");

    const isDatabaseValid = (regeneratedHash === certificate.certificateHash);

    // Blockchain verification
    let blockchainVerified = false;
    let blockchainError = false;
    try {
      // 1. Check if Revoked
      const isRevoked = await contract.isRevoked(certificateId);
      if (isRevoked) {
        return res.json({ valid: false, reason: "REVOKED", message: "Certificate has been revoked by the issuer." });
      }

      // 2. Check Validity
      blockchainVerified = await contract.verifyCertificate(
        certificateId,
        "0x" + (isDatabaseValid ? regeneratedHash : certificate.certificateHash)
      );
    } catch (err) {
      console.warn("Blockchain check failed:", err.message);
      blockchainError = true;
    }

    // Determine final validity
    // STRICT BLOCKCHAIN CHECK:
    // 1. If Blockchain confirms -> VALID
    // 2. If Blockchain Denies (and no network error) -> INVALID (Tampered)
    // 3. If Blockchain Error -> Fallback to DB (with warning status)

    let isValid = false;
    let failureReason = "Certificate not found or invalid";

    if (blockchainVerified) {
      isValid = true;
    } else if (!blockchainError) {
      // Network is UP, but Blockchain said NO.
      isValid = false;
      failureReason = "TAMPERED: Blockchain record mismatch.";
    } else {
      // Network is DOWN. Fallback to DB?
      // User asked for "using my blockchain", so we should be careful.
      // But standard practice is to trust DB if network is down, but flag it.
      if (isDatabaseValid) {
        isValid = true;
        // We will set status to PENDING_NETWORK below.
      } else {
        failureReason = "Invalid (DB mismatch + Blockchain Offline)";
      }
    }

    if (!isValid) {
      return res.json({
        valid: false,
        reason: "TAMPERED",
        message: failureReason
      });
    }

    // College approval check (for verifiers requesting specific confirmation)
    const verificationRequest = await VerificationRequest.findOne({
      certificateId,
      status: "APPROVED"
    });

    // Generate QR Code dynamically since it might not be in DB
    const QRCode = require("qrcode");
    const verifyUrl = `http://localhost:4000/certificates/view/${certificate.certificateId}`;
    const qrCodeData = await QRCode.toDataURL(verifyUrl);

    return res.json({
      valid: true,
      message: "CERTIFICATE_VERIFIED",
      certificate: {
        certificateId: certificate.certificateId,
        studentName: certificate.studentName,
        studentId: certificate.studentId,
        course: certificate.course,
        yearOfPassing: certificate.yearOfPassing,
        certificateType: certificate.certificateType,
        issuedByCollege: certificate.issuedByCollege,
        issuedAt: certificate.createdAt,
        qrCode: qrCodeData,          // ✅ Dynamically Generated QR Code
        templateImage: certificate.templateImage // ✅ Include Template
      },
      blockchainStatus: blockchainError ? "PENDING_NETWORK" : (blockchainVerified ? "VERIFIED" : "OFF_CHAIN"),
      collegeApproval: verificationRequest ? "APPROVED" : "NOT_REQUESTED"
    });

  } catch (err) {
    console.error("VERIFIER ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});

// =======================================
// VERIFIER: VIEW MY REQUEST HISTORY
// =======================================
router.get("/my-requests/:verifierId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.verifierId)) {
      return res.json({ success: true, data: [] });
    }

    const requests = await VerificationRequest.find({
      verifierId: req.params.verifierId
    }).sort({ requestedAt: -1 });

    res.json({
      success: true,
      data: requests
    });

  } catch (err) {
    console.error("REQUEST HISTORY ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch request history"
    });
  }
});

module.exports = router;
