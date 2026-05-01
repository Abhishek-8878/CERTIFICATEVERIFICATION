console.log("📍 RUNNING FROM:", __filename);
console.log("📂 CURRENT DIR:", process.cwd());

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const cors = require("cors");
require("dotenv").config();

const app = express();

/* =========================
   MIDDLEWARE
========================= */
app.use(cors()); // allow frontend (outside) to access backend
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* =========================
   DATABASE
========================= */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected");
    console.log("📦 DB NAME:", mongoose.connection.name);

    // ✅ AUTO-SYNC BLOCKCHAIN (Fixes Ganache Restart Issue)
    const { syncCertificates } = require("./sync_db_to_blockchain");
    syncCertificates();
  })
  .catch(err => {
    console.error("❌ MongoDB error:", err);
  });

/* =========================
   TEST ROUTE (VERY IMPORTANT)
========================= */
app.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Backend is working"
  });
});

/* =========================
   API ROUTES
========================= */
app.use("/college", require("./routes/college"));
app.use("/admin", require("./routes/admin"));



app.use("/student", require("./routes/student"));
app.use("/student", require("./routes/studentauth"));
app.use("/verifier", require("./routes/verifier"));
app.use("/auth", require("./routes/auth"));
app.use("/certificates", require("./routes/certificates"));
app.use(
  "/frontend",
  express.static(path.join(__dirname, "..", "frontend")));



/* =========================
   DEFAULT ROUTE
========================= */
app.get("/", (req, res) => {
  res.send("🚀 Blockchain Certificate Backend Running");
});

/* =========================
   START SERVER
========================= */
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
