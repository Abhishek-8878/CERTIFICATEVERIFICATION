const mongoose = require("mongoose");
const Certificate = require("./models/Certificate");
const { contract, getContractRW } = require("./blockchain/contract");
require("dotenv").config();

async function syncCertificates() {
    try {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(process.env.MONGO_URI);
            console.log("✅ Connected to DB (Sync Script)");
        }

        const certificates = await Certificate.find();
        console.log(`🔍 Found ${certificates.length} certificates in DB.`);

        for (const cert of certificates) {
            console.log(`\nChecking Certificate: ${cert.certificateId}`);

            // Check if valid on blockchain
            const isValid = await contract.verifyCertificate(
                cert.certificateId,
                "0x" + cert.certificateHash
            );

            if (isValid) {
                console.log(`✅ Already valid on blockchain.`);
            } else {
                console.log(`⚠️  Not found or invalid on blockchain. Re-issuing...`);
                try {
                    const contractRW = await getContractRW(); // ✅ Get Signer
                    const tx = await contractRW.issueCertificate(
                        cert.certificateId,
                        "0x" + cert.certificateHash
                    );
                    await tx.wait();
                    console.log(`✅ Successfully re-issued ${cert.certificateId}!`);
                } catch (err) {
                    console.error(`❌ Failed to re-issue ${cert.certificateId}:`, err.message);
                }
            }
        }

        console.log("\n✅ Sync Complete!");

    } catch (err) {
        console.error("Sync Error:", err);
    } finally {
        if (require.main === module) {
            process.exit(0);
        }
    }
}
// Export the function instead of running it
module.exports = { syncCertificates };

// Allow running directly via CLI (node sync_db_to_blockchain.js)
if (require.main === module) {
    // Connect DB if running directly
    const mongoose = require("mongoose");
    mongoose.connect(process.env.MONGO_URI).then(syncCertificates);
}
