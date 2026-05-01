require("dotenv").config();
const nodemailer = require("nodemailer");

async function testEmail() {
    console.log("🔍 Testing Email Configuration...");
    console.log(`👤 User: ${process.env.EMAIL_USER}`);

    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

    try {
        const info = await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: process.env.EMAIL_USER, // Send to self
            subject: "Test Email from Blockchain Project",
            text: "If you see this, your email configuration is working correctly! 🎉"
        });
        console.log("✅ Email sent successfully!");
        console.log("🆔 Message ID:", info.messageId);
    } catch (error) {
        console.error("❌ Email failed to send.");
        console.error(error);
    }
}

testEmail();
