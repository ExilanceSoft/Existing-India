// generateCronToken.js

const jwt = require("jsonwebtoken");

// Use the same JWT_SECRET as in your .env
const secret = "supersecurekey"; // 👈 Must match JWT_SECRET in .env

const token = jwt.sign(
  { role: "cron" },       // ✅ Only 'cron' role will be accepted
  secret,
  { expiresIn: "7d" }     // Valid for 7 days
);

console.log("CRON_API_KEY =", token);
