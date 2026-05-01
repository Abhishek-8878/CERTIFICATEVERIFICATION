========================================================
PROJECT DEMO & SETUP GUIDE
Blockchain-Based Certificate Verification System
========================================================

AUTHOR: Abhishek
COURSE: MCA
PROJECT TYPE: Blockchain Application
========================================================


--------------------------------------------------------
1. PROJECT OVERVIEW
--------------------------------------------------------

The Blockchain-Based Certificate Verification System is a secure
application designed to issue, store, and verify academic certificates.
It prevents fake and duplicate certificates using cryptographic hashing
(SHA-256) and blockchain verification concepts.

The system contains three main modules:
1) Admin
2) Student
3) Verifier / Company


--------------------------------------------------------
2. TECHNOLOGY STACK
--------------------------------------------------------

Frontend:
- HTML
- CSS (with Dark Mode)
- JavaScript (Fetch API)

Backend:
- Node.js
- Express.js

Database:
- MongoDB Atlas (Cloud Database)

Blockchain:
- Solidity Smart Contract
- ethers.js


--------------------------------------------------------
3. PROJECT STRUCTURE
--------------------------------------------------------

Blockchain-Certification-UI
|
|-- backend
|   |-- models
|   |   |-- Certificate.js
|   |
|   |-- routes
|   |   |-- admin.js
|   |   |-- student.js
|   |   |-- verifier.js
|   |
|   |-- blockchain
|   |   |-- contract.js
|   |
|   |-- server.js
|   |-- .env
|   |-- package.json
|
|-- frontend
|   |-- admin.html
|   |-- student.html
|   |-- verifier.html
|   |-- style.css
|
|-- README.md
|-- PROJECT_DEMO_AND_SETUP.txt


--------------------------------------------------------
4. HOW TO START AND DISPLAY THE PROJECT (DEMO STEPS)
--------------------------------------------------------

STEP 1: OPEN MONGODB (ATLAS)

What to SAY:
"This project uses MongoDB Atlas, a cloud database, so no local MongoDB
service is required."

What to DO:
1. Open MongoDB Compass
2. Paste Atlas connection string
3. Click Connect
4. Open database: certdb
5. Open collection: certificates

MongoDB is now ready.


--------------------------------------------------------

STEP 2: START BACKEND SERVER

What to SAY:
"The backend is developed using Node.js and Express. It handles
certificate issuance, hashing, database operations, and verification."

What to DO:
1. Open Terminal / Command Prompt
2. Go to backend folder:

   cd backend

3. Install dependencies (only first time):

   npm install

4. Start backend server:

   npm start

Expected Output:
Server running on port 4000
MongoDB connected

Backend is now running.


--------------------------------------------------------

STEP 3: OPEN ADMIN MODULE (ISSUE CERTIFICATE)

What to SAY:
"The Admin module is used to issue certificates and generate cryptographic
hashes."

What to DO:
1. Open frontend/admin.html in browser
2. Enter:
   - Certificate ID
   - Student Name
   - Student ID
   - Course
   - Issued By
3. Click "Issue Certificate"

What Happens:
- SHA-256 hash is generated
- Certificate stored in MongoDB
- Hash prepared for blockchain verification


--------------------------------------------------------

STEP 4: SHOW DATABASE PROOF

What to SAY:
"Now I will show that the certificate and hash are stored securely."

What to DO:
1. Go back to MongoDB Compass
2. Refresh certificates collection
3. Show fields:
   - certificateId
   - studentName
   - course
   - certificateHash
   - revoked: false


--------------------------------------------------------

STEP 5: OPEN STUDENT MODULE (VIEW CERTIFICATE)

What to SAY:
"The Student module allows students to view their certificate and status."

What to DO:
1. Open frontend/student.html
2. Enter Certificate ID
3. Click "View Certificate"

Result:
- Certificate details displayed
- Status shown as VALID


--------------------------------------------------------

STEP 6: OPEN VERIFIER MODULE (VERIFY CERTIFICATE)

What to SAY:
"The Verifier module is used by companies to verify certificate authenticity."

What to DO:
1. Open frontend/verifier.html
2. Enter Certificate ID
3. Click "Verify Certificate"

What Happens:
- Certificate fetched from MongoDB
- Hash re-generated
- Hash compared
- Blockchain verification logic applied

Result:
Certificate is valid (Blockchain verified)


--------------------------------------------------------

STEP 7: UI FEATURES (OPTIONAL)

What to SAY:
"The UI includes a navigation bar and dark mode for better usability."

What to DO:
- Use navbar to switch modules
- Click Dark Mode toggle


--------------------------------------------------------
5. SYSTEM ARCHITECTURE (TEXT DESCRIPTION)
--------------------------------------------------------

Admin / Student / Verifier (Browser)
        |
        v
Frontend UI (HTML, CSS, JS)
        |
        v
Backend API (Node.js + Express)
        |
        |---- MongoDB Atlas (Certificate Data & Hash)
        |
        |---- Blockchain (Smart Contract Hash Verification)


--------------------------------------------------------
6. SECURITY FEATURES
--------------------------------------------------------

- SHA-256 cryptographic hashing
- Duplicate certificate prevention
- Tamper detection
- Blockchain-based verification logic
- Certificate revocation support


--------------------------------------------------------
7. VIVA-READY EXPLANATION
--------------------------------------------------------

"The system ensures certificate authenticity by generating a SHA-256 hash
from certificate details, storing it in MongoDB, and verifying the hash
using blockchain logic to detect tampering or forgery."


--------------------------------------------------------
8. DEMO FLOW (ONE-LINE MEMORY)
--------------------------------------------------------

MongoDB → Backend → Admin Issue → Database Proof →
Student View → Verifier Verify


--------------------------------------------------------
9. PROJECT STATUS
--------------------------------------------------------

✔ Backend complete
✔ MongoDB connected
✔ Blockchain logic implemented
✔ Admin / Student / Verifier modules working
✔ UI with Navbar and Dark Mode
✔ Fully tested


--------------------------------------------------------
END OF FILE
--------------------------------------------------------
