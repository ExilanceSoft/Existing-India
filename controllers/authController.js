//controllers/authController.js

const bcrypt = require("bcryptjs");
const slugify = require("slugify");
const User = require("../models/User");
const Organizer = require("../models/Organizer");
const Otp = require("../models/Otp");
const generateToken = require("../utils/generateToken");
const sendOtpEmail = require("../utils/sendOtpEmail");

// Register a new organizer (user + organizer profile)
exports.registerOrganizer = async (req, res) => {
  try {
    const {
      firstName, lastName, email, phone, password, dateOfBirth,
      organizationName, description,
      contactEmail, contactPhone, website,
      facebook, twitter, instagram,
      street, city, state, pincode, country,
      primaryColor, secondaryColor,
      accountHolderName, accountNumber, routingNumber, paymentProcessorId,
      autoApproveRefunds, defaultRefundPolicy, timezone
    } = req.body;

    if (!firstName || !lastName || !email || !phone || !password || !organizationName || !contactEmail || !contactPhone || !street || !city || !state || !pincode || !country) {
      return res.status(400).json({ message: "Required fields missing." });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already exists." });

    const avatar = req.files?.avatar?.[0]?.filename
      ? `/api/uploads/${req.files.avatar[0].filename}`
      : null;
    const logo = req.files?.logo?.[0]?.filename
      ? `/api/uploads/${req.files.logo[0].filename}`
      : null;
    const banner = req.files?.banner?.[0]?.filename
      ? `/api/uploads/${req.files.banner[0].filename}`
      : null;

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      email,
      profile: {
        firstName,
        lastName,
        phone,
        avatar,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        preferences: { newsletter: false, eventReminders: false, promotionalEmails: false }
      },
      address: { street, city, state, zipCode: pincode, country },
      auth: {
        provider: "email",
        providerId: email,
        passwordHash,
        emailVerified: false
      },
      roles: ["organizer"],
      status: "pending"
    });

    await Organizer.create({
      userId: user._id,
      organizationName,
      slug: slugify(organizationName, { lower: true }),
      description,
      contactInfo: {
        email: contactEmail,
        phone: contactPhone,
        website,
        socialMedia: { facebook, twitter, instagram }
      },
      address: { street, city, state, zipCode: pincode, country },
      branding: {
        logo,
        banner,
        primaryColor,
        secondaryColor
      },
      verification: {
        status: "pending",
        documents: []
      },
      bankingInfo: {
        accountHolderName,
        accountNumber,
        routingNumber,
        paymentProcessorId
      },
      settings: {
        autoApproveRefunds: autoApproveRefunds === "true",
        defaultRefundPolicy,
        timezone
      },
      stats: {
        totalEvents: 0,
        totalTicketsSold: 0,
        totalRevenue: 0,
        averageRating: 0
      },
      status: "pending"
    });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await Otp.findOneAndUpdate(
      { email },
      { email, otp, expiresAt: new Date(Date.now() + 10 * 60000) },
      { upsert: true }
    );

    await sendOtpEmail(email, otp, firstName);
    return res.status(201).json({ message: "Registration successful. OTP sent to email." });
  } catch (err) {
    console.error("Registration error:", err);
    return res.status(500).json({ message: err.message });
  }
};



// Verify email using OTP
exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required." });
    }

    // Find OTP record for the email
    const record = await Otp.findOne({ email });
    if (!record) {
      return res.status(400).json({ message: "OTP not found. Please register or request OTP again." });
    }
    // Check if OTP matches and is not expired
    if (record.otp !== otp || record.expiresAt < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP." });
    }

    // OTP is valid. Update the user's emailVerified and status.
    const user = await User.findOneAndUpdate(
      { email: email },
      { 
        "auth.emailVerified": true, 
        status: "pending",              // Mark user as active now that email is verified
        updatedAt: Date.now()
      },
      { new: true }
    );
    // Optional: Also mark organizer as pending verified (already pending by default)

    // Remove used OTP records for this email
    await Otp.deleteMany({ email: email });

    // Generate a JWT token for the user to login immediately if needed
    const token = generateToken(user);
    return res.status(200).json({ message: "Email verified successfully.", token });
  } catch (err) {
    console.error("Error in verifyOtp:", err);
    return res.status(500).json({ message: err.message });
  }
};

// Login with email and password
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ message: "Email and password are required." });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found." });

    const isMatch = await bcrypt.compare(password, user.auth.passwordHash);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials." });

    // ✅ Always generate a new OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60000); // 10 min expiry

    await Otp.findOneAndUpdate(
      { email },
      { email, otp: otpCode, expiresAt },
      { upsert: true }
    );

    await sendOtpEmail(email, otpCode, user.profile?.firstName || "User");

    return res.status(200).json({
      message: "OTP sent. Please verify to complete login.",
      userId: user._id,
      email: user.email
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error." });
  }
};


exports.verifyLoginOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp)
      return res.status(400).json({ message: "Email and OTP are required." });

    const otpRecord = await Otp.findOne({ email });

    if (!otpRecord || otpRecord.otp !== otp || otpRecord.expiresAt < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP." });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found." });

    // ✅ Mark email as verified if not already
    if (!user.auth.emailVerified) user.auth.emailVerified = true;

    user.auth.lastLogin = new Date();
    user.auth.loginCount = (user.auth.loginCount || 0) + 1;
    await user.save();

    await Otp.deleteMany({ email }); // clear old OTPs

    const token = generateToken(user);

    return res.status(200).json({
      message: "OTP verified. Login complete.",
      token
    });
  } catch (err) {
    console.error("OTP verification error:", err);
    res.status(500).json({ message: "Server error." });
  }
};


// Forgot Password - Send OTP to email
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required." });

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "User not found." });
    }

    // Generate OTP and save (upsert in case one already exists)
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60000);
    await Otp.findOneAndUpdate(
      { email: email },
      { email: email, otp: otpCode, expiresAt: otpExpiry },
      { upsert: true, new: true }
    );

    // Send OTP email for password reset (using user's first name if available)
    const name = user.profile.firstName || "User";
    await sendOtpEmail(email, otpCode, name);

    return res.status(200).json({ message: "OTP sent to email for password reset." });
  } catch (err) {
    console.error("Error in forgotPassword:", err);
    return res.status(500).json({ message: err.message });
  }
};

// Reset Password using OTP
exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: "Email, OTP, and new password are required." });
    }

    // Verify OTP record
    const record = await Otp.findOne({ email });
    if (!record || record.otp !== otp || record.expiresAt < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP." });
    }

    // OTP is valid, update the user's password
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await User.findOneAndUpdate(
      { email: email },
      { "auth.passwordHash": passwordHash },
      { new: true }
    );

    // Remove OTP records for this email
    await Otp.deleteMany({ email: email });

    return res.status(200).json({ message: "Password reset successful. You can now log in with the new password." });
  } catch (err) {
    console.error("Error in resetPassword:", err);
    return res.status(500).json({ message: err.message });
  }
};

// Upload KYC documents (for organizers)
exports.uploadKYC = async (req, res) => {
  try {
    const userId = req.user._id;
    const files = req.files;

    if (!files || files.length === 0) {
      return res.status(400).json({ message: "No KYC documents uploaded." });
    }

    const organizer = await Organizer.findOne({ userId });
    if (!organizer) {
      return res.status(404).json({ message: "Organizer not found." });
    }

    const documents = files.map(file => ({
      type: "kyc",
      url: `/api/uploads/kyc/${file.filename}`,
      uploadedAt: new Date()
    }));

    organizer.verification.documents.push(...documents);
    organizer.updatedAt = new Date();

    await organizer.save();

    return res.status(200).json({ message: "KYC uploaded successfully.", documents });
  } catch (err) {
    console.error("KYC upload error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// Logout - just clear session info or log lastLogout
exports.logout = async (req, res) => {
  try {
    const userId = req.user._id;

    await User.findByIdAndUpdate(userId, {
      "auth.lastLogout": new Date(),
      updatedAt: new Date()
    });

    // Token is stateless - just notify client to delete token
    return res.status(200).json({ message: "Logout successful. Please remove token on client." });
  } catch (err) {
    console.error("Logout error:", err);
    return res.status(500).json({ message: "Server error during logout." });
  }
};



// REGISTER ADMIN (only one allowed if verified)
exports.registerAdmin = async (req, res) => {
  try {
    const { firstName, lastName, email, password, phone } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !email || !password || !phone) {
      return res.status(400).json({ message: "All fields required." });
    }

    // Check if a verified admin already exists
    const verifiedAdmin = await User.findOne({
      roles: "admin",
      "auth.emailVerified": true,
      status: { $in: ["active", "pending"] }
    });

    if (verifiedAdmin) {
      return res.status(403).json({ message: "Admin already registered and verified." });
    }

    // Check if the requesting email already exists as admin (to allow re-register for unverified case)
    const existing = await User.findOne({ email });
    if (existing && existing.roles.includes("admin")) {
      return res.status(400).json({ message: "This email is already registered as admin." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      email,
      profile: { firstName, lastName, phone },
      auth: {
        provider: "email",
        providerId: email,
        passwordHash,
        emailVerified: false
      },
      roles: ["admin"],
      status: "pending"
    });

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await Otp.findOneAndUpdate(
      { email },
      {
        email,
        otp,
        expiresAt: new Date(Date.now() + 10 * 60000)
      },
      { upsert: true }
    );

    // Send OTP
    await sendOtpEmail(email, otp, firstName);

    return res.status(201).json({
      message: "Admin registered. OTP sent to email."
    });
  } catch (err) {
    console.error("Admin register error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// VERIFY ADMIN OTP
exports.verifyAdmin = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp)
      return res.status(400).json({ message: "Email and OTP are required." });

    const record = await Otp.findOne({ email });
    if (!record || record.otp !== otp || record.expiresAt < Date.now())
      return res.status(400).json({ message: "Invalid or expired OTP." });

    const user = await User.findOneAndUpdate(
      { email },
      { "auth.emailVerified": true, status: "active" },
      { new: true }
    );

    await Otp.deleteMany({ email });

    const token = generateToken(user);
    return res.status(200).json({ message: "Admin verified successfully.", token });
  } catch (err) {
    console.error("Verify admin error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// ADMIN LOGIN
exports.loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email and password are required." });

    const user = await User.findOne({ email, roles: "admin" });
    if (!user)
      return res.status(404).json({ message: "Admin not found." });

    const isMatch = await bcrypt.compare(password, user.auth.passwordHash);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials." });

    if (user.status !== "active")
      return res.status(403).json({ message: "Admin account is not active." });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await Otp.findOneAndUpdate(
      { email },
      { email, otp, expiresAt: new Date(Date.now() + 10 * 60000) },
      { upsert: true }
    );

    await sendOtpEmail(email, otp, user.profile?.firstName || "Admin");
    return res.status(200).json({ message: "OTP sent to admin email." });
  } catch (err) {
    console.error("Admin login error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// VERIFY LOGIN OTP
exports.verifyAdminLoginOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp)
      return res.status(400).json({ message: "Email and OTP are required." });

    const record = await Otp.findOne({ email });
    if (!record || record.otp !== otp || record.expiresAt < Date.now())
      return res.status(400).json({ message: "Invalid or expired OTP." });

    const user = await User.findOne({ email, roles: "admin" });
    if (!user)
      return res.status(404).json({ message: "Admin not found." });

    user.auth.lastLogin = new Date();
    await user.save();

    await Otp.deleteMany({ email });

    const token = generateToken(user);
    return res.status(200).json({ message: "Admin login successful.", token });
  } catch (err) {
    console.error("Verify login OTP error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// FORGOT PASSWORD
exports.forgotAdminPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email)
      return res.status(400).json({ message: "Email required." });

    const user = await User.findOne({ email, roles: "admin" });
    if (!user)
      return res.status(400).json({ message: "Admin not found." });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await Otp.findOneAndUpdate(
      { email },
      { email, otp, expiresAt: new Date(Date.now() + 10 * 60000) },
      { upsert: true }
    );

    await sendOtpEmail(email, otp, user.profile.firstName || "Admin");
    return res.status(200).json({ message: "OTP sent for password reset." });
  } catch (err) {
    console.error("Forgot password error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// RESET PASSWORD
exports.resetAdminPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword)
      return res.status(400).json({ message: "Email, OTP, and password required." });

    const record = await Otp.findOne({ email });
    if (!record || record.otp !== otp || record.expiresAt < Date.now())
      return res.status(400).json({ message: "Invalid or expired OTP." });

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await User.findOneAndUpdate({ email }, { "auth.passwordHash": passwordHash });

    await Otp.deleteMany({ email });
    return res.status(200).json({ message: "Admin password reset successful." });
  } catch (err) {
    console.error("Reset password error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// LOGOUT
exports.logoutAdmin = async (req, res) => {
  try {
    const userId = req.user._id;
    await User.findByIdAndUpdate(userId, {
      "auth.lastLogout": new Date(),
      updatedAt: new Date()
    });

    return res.status(200).json({ message: "Admin logout successful." });
  } catch (err) {
    console.error("Logout error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};




//USER AUTHORIZATION:



// Register User
exports.registerUser = async (req, res) => {
  try {
    const {
      firstName, lastName, email, phone, password, dateOfBirth, gender,
      street, city, state, zipCode, country,
      newsletter, eventReminders, promotionalEmails
    } = req.body;

    if (!firstName || !email || !password || !phone) {
      return res.status(400).json({ message: "Required fields missing." });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "User already exists." });
    }

    const avatar = req.files?.avatar?.[0]?.filename
      ? `/api/uploads/${req.files.avatar[0].filename}`
      : null;

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      email,
      profile: {
        firstName,
        lastName,
        phone,
        avatar,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        preferences: {
          newsletter: newsletter === "true",
          eventReminders: eventReminders === "true",
          promotionalEmails: promotionalEmails === "true"
        }
      },
      address: { street, city, state, zipCode, country },
      auth: {
        provider: "email",
        providerId: email,
        passwordHash,
        emailVerified: false
      },
      roles: ["user"],
      status: "pending"
    });
    
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await Otp.findOneAndUpdate(
      { email },
      { email, otp, expiresAt: new Date(Date.now() + 10 * 60000) },
      { upsert: true }
    );

    await sendOtpEmail(email, otp, firstName);
    return res.status(201).json({ message: "Registration successful. OTP sent to email." });
  } catch (err) {
    console.error("User Register Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// Verify User Email using OTP
exports.verifyUserOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp)
      return res.status(400).json({ message: "Email and OTP are required." });

    const record = await Otp.findOne({ email });
    if (!record || record.otp !== otp || record.expiresAt < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP." });
    }

    const user = await User.findOneAndUpdate(
      { email },
      { "auth.emailVerified": true, status: "active" },
      { new: true }
    );

    await Otp.deleteMany({ email });

    const token = generateToken(user);
    return res.status(200).json({ message: "User verified successfully.", token });
  } catch (err) {
    console.error("Verify User OTP Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// Login User
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email and password required." });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ message: "User not found." });

    // ❌ Block suspended or deleted users
    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account is suspended. Contact support." });
    }
    if (user.status === "deleted") {
      return res.status(403).json({ message: "Your account has been deleted." });
    }

    const isMatch = await bcrypt.compare(password, user.auth.passwordHash);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials." });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await Otp.findOneAndUpdate(
      { email },
      { email, otp, expiresAt: new Date(Date.now() + 10 * 60000) },
      { upsert: true }
    );

    await sendOtpEmail(email, otp, user.profile?.firstName || "User");
    return res.status(200).json({ message: "OTP sent to email." });
  } catch (err) {
    console.error("Login Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// Verify Login OTP
exports.verifyUserLoginOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp)
      return res.status(400).json({ message: "Email and OTP are required." });

    const record = await Otp.findOne({ email });
    if (!record || record.otp !== otp || record.expiresAt < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP." });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found." });

    user.auth.lastLogin = new Date();
    await user.save();

    await Otp.deleteMany({ email });

    const token = generateToken(user);
    return res.status(200).json({ message: "User login successful.", token });
  } catch (err) {
    console.error("Verify login OTP error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// Forgot Password
exports.forgotUserPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email)
      return res.status(400).json({ message: "Email is required." });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(404).json({ message: "User not found." });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await Otp.findOneAndUpdate(
      { email },
      { email, otp, expiresAt: new Date(Date.now() + 10 * 60000) },
      { upsert: true }
    );

    await sendOtpEmail(email, otp, user.profile?.firstName || "User");
    return res.status(200).json({ message: "OTP sent for password reset." });
  } catch (err) {
    console.error("Forgot password error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// Reset Password
exports.resetUserPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword)
      return res.status(400).json({ message: "All fields are required." });

    const record = await Otp.findOne({ email });
    if (!record || record.otp !== otp || record.expiresAt < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP." });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await User.findOneAndUpdate(
      { email },
      { "auth.passwordHash": passwordHash }
    );

    await Otp.deleteMany({ email });
    return res.status(200).json({ message: "Password reset successful." });
  } catch (err) {
    console.error("Reset password error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// Logout
exports.logoutUser = async (req, res) => {
  try {
    const userId = req.user._id;
    await User.findByIdAndUpdate(userId, {
      "auth.lastLogout": new Date(),
      updatedAt: new Date()
    });

    return res.status(200).json({ message: "User logout successful." });
  } catch (err) {
    console.error("Logout error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};


