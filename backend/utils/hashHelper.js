const nodeCrypto = require("crypto");

/**
 * Standardized Hashing Logic for Certificates
 * Format: certificateId|studentId|studentName|course|yearOfPassing|issuedByCollege
 */
function generateCertificateHash(cert) {
    const fields = [
        cert.certificateId,
        cert.studentId || "N/A",
        cert.studentName || "N/A",
        cert.course || "N/A",
        cert.yearOfPassing || "2024",
        cert.academicYear || "N/A", // ✅ Include Academic Year
        cert.issuedByCollege || "SYSTEM_ADMIN"
    ];

    const hashData = fields.join("|");

    return nodeCrypto
        .createHash("sha256")
        .update(hashData)
        .digest("hex");
}

module.exports = { generateCertificateHash };
