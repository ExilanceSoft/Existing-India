// routes/organizerRoutes.js
const express = require("express");
const router = express.Router();
const upload = require("../config/multer");
const uploads = require("../config/uploads");
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");
const authController = require("../controllers/authController");
const Organizer = require("../models/Organizer");
const User = require("../models/User");

/**
 * @swagger
 * /api/organizer/kyc:
 *   post:
 *     tags: [Organizer]
 *     summary: Upload KYC documents
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               documents:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: KYC submitted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "KYC documents received for verification"
 */
router.post(
  "/kyc",
  authenticate,
  allowRoles("organizer"),
  upload.array("documents"),
  authController.uploadKYC
);

/**
 * @swagger
 * /api/organizer/me:
 *   get:
 *     tags: [Organizer]
 *     summary: Get organizer profile
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Organizer profile retrieved
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/OrganizerFullProfile'
 */
router.get("/me", authenticate, allowRoles("organizer"), async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const organizer = await Organizer.findOne({ userId: user._id });
    if (!organizer) return res.status(404).json({ message: "Organizer not found" });

    return res.status(200).json({ user, organizer });
  } catch (err) {
    console.error("Fetch organizer error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * @swagger
 * /api/organizer/me:
 *   put:
 *     tags: [Organizer]
 *     summary: Update organizer profile
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/OrganizerProfileUpdate'
 *     responses:
 *       200:
 *         description: Organizer profile updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/OrganizerFullProfile'
 */
router.put("/me", authenticate, allowRoles("organizer"), uploads.fields([
  { name: "logo", maxCount: 1 },
  { name: "banner", maxCount: 1 }
]), async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const organizer = await Organizer.findOne({ userId: user._id });
    if (!organizer) return res.status(404).json({ message: "Organizer not found" });

    const {
      firstName, lastName, phone, dateOfBirth,
      organizationName, description,
      contactEmail, contactPhone, website,
      facebook, twitter, instagram,
      street, city, state, pincode, country,
      primaryColor, secondaryColor,
      accountHolderName, accountNumber, routingNumber, paymentProcessorId,
      autoApproveRefunds, defaultRefundPolicy, timezone
    } = req.body;

    // Update User
    if (firstName) user.profile.firstName = firstName;
    if (lastName) user.profile.lastName = lastName;
    if (phone) user.profile.phone = phone;
    if (dateOfBirth) user.profile.dateOfBirth = new Date(dateOfBirth);
    user.address = { street, city, state, zipCode: pincode, country };
    user.updatedAt = new Date();
    await user.save();

    // Update Organizer
    if (organizationName) organizer.organizationName = organizationName;
    if (description) organizer.description = description;
    organizer.contactInfo = {
      email: contactEmail || organizer.contactInfo.email,
      phone: contactPhone || organizer.contactInfo.phone,
      website: website || organizer.contactInfo.website,
      socialMedia: { facebook, twitter, instagram }
    };
    organizer.address = { street, city, state, zipCode: pincode, country };

    // Optional file upload
    if (req.files?.logo) {
      const logoFile = req.files.logo[0];
      organizer.branding.logo = `/api/uploads/${logoFile.filename}`;
    }
    if (req.files?.banner) {
      const bannerFile = req.files.banner[0];
      organizer.branding.banner = `/api/uploads/${bannerFile.filename}`;
    }

    organizer.branding.primaryColor = primaryColor;
    organizer.branding.secondaryColor = secondaryColor;

    organizer.bankingInfo = {
      accountHolderName,
      accountNumber,
      routingNumber,
      paymentProcessorId
    };

    organizer.settings = {
      autoApproveRefunds: autoApproveRefunds === "true",
      defaultRefundPolicy,
      timezone
    };

    organizer.updatedAt = new Date();
    await organizer.save();

    return res.status(200).json({ message: "Organizer profile updated successfully" });
  } catch (err) {
    console.error("Update organizer error:", err);
    return res.status(500).json({ message: "Server error." });
  }
});

module.exports = router;