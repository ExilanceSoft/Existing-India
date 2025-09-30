// routes/auth.js

const express = require("express");
const router = express.Router();
const uploads = require("../config/uploads");
const upload = require("../config/multer");
const authController = require("../controllers/authController");
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");
const validate = require("../middlewares/validate");
const { organizerRegistrationSchema } = require("../validators/organizerValidator");

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: User authentication and authorization
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     OrganizerRegistration:
 *       type: object
 *       required:
 *         - firstName
 *         - lastName
 *         - email
 *         - phone
 *         - password
 *         - organizationName
 *         - contactEmail
 *         - contactPhone
 *         - street
 *         - city
 *         - state
 *         - pincode
 *         - country
 *       properties:
 *         firstName:
 *           type: string
 *         lastName:
 *           type: string
 *         email:
 *           type: string
 *           format: email
 *         phone:
 *           type: string
 *         password:
 *           type: string
 *         dateOfBirth:
 *           type: string
 *           format: date
 *         organizationName:
 *           type: string
 *         description:
 *           type: string
 *         contactEmail:
 *           type: string
 *           format: email
 *         contactPhone:
 *           type: string
 *         website:
 *           type: string
 *         facebook:
 *           type: string
 *         twitter:
 *           type: string
 *         instagram:
 *           type: string
 *         street:
 *           type: string
 *         city:
 *           type: string
 *         state:
 *           type: string
 *         pincode:
 *           type: string
 *         country:
 *           type: string
 *         primaryColor:
 *           type: string
 *         secondaryColor:
 *           type: string
 *         accountHolderName:
 *           type: string
 *         accountNumber:
 *           type: string
 *         routingNumber:
 *           type: string
 *         paymentProcessorId:
 *           type: string
 *         autoApproveRefunds:
 *           type: boolean
 *         defaultRefundPolicy:
 *           type: string
 *         timezone:
 *           type: string
 *         avatar:
 *           type: string
 *           format: binary
 *         logo:
 *           type: string
 *           format: binary
 *         banner:
 *           type: string
 *           format: binary
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register Organizer
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/OrganizerRegistration'
 *     responses:
 *       201:
 *         description: Registration successful
 *       400:
 *         description: Validation error
 *       500:
 *         description: Server error
 */
router.post(
  "/register",
  uploads.fields([
    { name: "avatar", maxCount: 1 },
    { name: "logo", maxCount: 1 },
    { name: "banner", maxCount: 1 }
  ]),
  validate(organizerRegistrationSchema),
  authController.registerOrganizer
);

/**
 * @swagger
 * /api/auth/verify:
 *   post:
 *     summary: Verify email OTP for organizer
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: organizer@example.com
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Email verified successfully
 *       400:
 *         description: Invalid OTP
 *       500:
 *         description: Server error
 */
router.post("/verify", authController.verifyOtp);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login organizer
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: organizer@example.com
 *               password:
 *                 type: string
 *                 example: "password123"
 *     responses:
 *       200:
 *         description: OTP sent to email
 *       401:
 *         description: Invalid credentials
 *       500:
 *         description: Server error
 */
router.post("/login", authController.login);

/**
 * @swagger
 * /api/auth/verify-login-otp:
 *   post:
 *     summary: Verify login OTP for organizer
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: organizer@example.com
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Login successful
 *       400:
 *         description: Invalid OTP
 *       500:
 *         description: Server error
 */
router.post("/verify-login-otp", authController.verifyLoginOtp);

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Forgot password request for organizer
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: organizer@example.com
 *     responses:
 *       200:
 *         description: Password reset OTP sent
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.post("/forgot-password", authController.forgotPassword);

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset password for organizer
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *               - newPassword
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: organizer@example.com
 *               otp:
 *                 type: string
 *                 example: "123456"
 *               newPassword:
 *                 type: string
 *                 example: "newpassword123"
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Invalid OTP or weak password
 *       500:
 *         description: Server error
 */
router.post("/reset-password", authController.resetPassword);

/**
 * @swagger
 * /api/auth/organizer/kyc:
 *   post:
 *     summary: Upload KYC documents for organizer
 *     tags: [Authentication]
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
 *         description: KYC documents uploaded
 *       500:
 *         description: Server error
 */
router.post("/organizer/kyc", authenticate, allowRoles("organizer"), upload.array("documents"), authController.uploadKYC);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout organizer
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post("/logout", authenticate, allowRoles("organizer"), authController.logout);

// Admin Auth Routes

/**
 * @swagger
 * /api/auth/admin/register:
 *   post:
 *     summary: Register Admin (One-time only)
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - email
 *               - password
 *               - phone
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: "John"
 *               lastName:
 *                 type: string
 *                 example: "Doe"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "admin@example.com"
 *               password:
 *                 type: string
 *                 example: "admin123"
 *               phone:
 *                 type: string
 *                 example: "+1234567890"
 *     responses:
 *       201:
 *         description: Admin registered successfully
 *       403:
 *         description: Admin already exists
 *       500:
 *         description: Server error
 */
router.post("/admin/register", uploads.none(), authController.registerAdmin);

/**
 * @swagger
 * /api/auth/admin/verify:
 *   post:
 *     summary: Verify Admin OTP
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "admin@example.com"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Admin verified successfully
 *       400:
 *         description: Invalid OTP
 *       500:
 *         description: Server error
 */
router.post("/admin/verify", uploads.none(), authController.verifyAdmin);

/**
 * @swagger
 * /api/auth/admin/login:
 *   post:
 *     summary: Login Admin
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "admin@example.com"
 *               password:
 *                 type: string
 *                 example: "admin123"
 *     responses:
 *       200:
 *         description: OTP sent to admin email
 *       401:
 *         description: Invalid credentials
 *       500:
 *         description: Server error
 */
router.post("/admin/login", uploads.none(), authController.loginAdmin);

/**
 * @swagger
 * /api/auth/admin/verify-login-otp:
 *   post:
 *     summary: Verify Admin Login OTP
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "admin@example.com"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: Admin login successful
 *       400:
 *         description: Invalid OTP
 *       500:
 *         description: Server error
 */
router.post("/admin/verify-login-otp", uploads.none(), authController.verifyAdminLoginOtp);

/**
 * @swagger
 * /api/auth/admin/forgot-password:
 *   post:
 *     summary: Admin forgot password
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "admin@example.com"
 *     responses:
 *       200:
 *         description: Password reset OTP sent
 *       404:
 *         description: Admin not found
 *       500:
 *         description: Server error
 */
router.post("/admin/forgot-password", uploads.none(), authController.forgotAdminPassword);

/**
 * @swagger
 * /api/auth/admin/reset-password:
 *   post:
 *     summary: Reset Admin password
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *               - newPassword
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "admin@example.com"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *               newPassword:
 *                 type: string
 *                 example: "newadmin123"
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Invalid OTP
 *       500:
 *         description: Server error
 */
router.post("/admin/reset-password", uploads.none(), authController.resetAdminPassword);

/**
 * @swagger
 * /api/auth/admin/logout:
 *   post:
 *     summary: Logout Admin
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin logout successful
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post("/admin/logout", authenticate, allowRoles("admin"), authController.logoutAdmin);

// User Auth Routes

/**
 * @swagger
 * components:
 *   schemas:
 *     UserRegistration:
 *       type: object
 *       required:
 *         - firstName
 *         - email
 *         - password
 *         - phone
 *       properties:
 *         firstName:
 *           type: string
 *           example: "John"
 *         lastName:
 *           type: string
 *           example: "Doe"
 *         email:
 *           type: string
 *           format: email
 *           example: "user@example.com"
 *         password:
 *           type: string
 *           example: "password123"
 *         phone:
 *           type: string
 *           example: "+1234567890"
 *         dateOfBirth:
 *           type: string
 *           format: date
 *           example: "1990-01-01"
 *         gender:
 *           type: string
 *           example: "male"
 *         street:
 *           type: string
 *           example: "123 Main St"
 *         city:
 *           type: string
 *           example: "New York"
 *         state:
 *           type: string
 *           example: "NY"
 *         zipCode:
 *           type: string
 *           example: "10001"
 *         country:
 *           type: string
 *           example: "USA"
 *         newsletter:
 *           type: boolean
 *           example: true
 *         eventReminders:
 *           type: boolean
 *           example: true
 *         promotionalEmails:
 *           type: boolean
 *           example: false
 *         avatar:
 *           type: string
 *           format: binary
 */

/**
 * @swagger
 * /api/auth/user/register:
 *   post:
 *     summary: Register User
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/UserRegistration'
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Validation error
 *       500:
 *         description: Server error
 */
router.post(
  "/user/register",
  uploads.fields([{ name: "avatar", maxCount: 1 }]),
  authController.registerUser
);

/**
 * @swagger
 * /api/auth/user/verify:
 *   post:
 *     summary: Verify User OTP
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: User verified successfully
 *       400:
 *         description: Invalid OTP
 *       500:
 *         description: Server error
 */
router.post("/user/verify", uploads.none(), authController.verifyUserOtp);

/**
 * @swagger
 * /api/auth/user/login:
 *   post:
 *     summary: Login User
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *               password:
 *                 type: string
 *                 example: "password123"
 *     responses:
 *       200:
 *         description: OTP sent to user email
 *       401:
 *         description: Invalid credentials
 *       500:
 *         description: Server error
 */
router.post("/user/login", uploads.none(), authController.loginUser);

/**
 * @swagger
 * /api/auth/user/verify-login-otp:
 *   post:
 *     summary: Verify User Login OTP
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: User login successful
 *       400:
 *         description: Invalid OTP
 *       500:
 *         description: Server error
 */
router.post("/user/verify-login-otp", uploads.none(), authController.verifyUserLoginOtp);

/**
 * @swagger
 * /api/auth/user/forgot-password:
 *   post:
 *     summary: User forgot password
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *     responses:
 *       200:
 *         description: Password reset OTP sent
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.post("/user/forgot-password", uploads.none(), authController.forgotUserPassword);

/**
 * @swagger
 * /api/auth/user/reset-password:
 *   post:
 *     summary: Reset User password
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - otp
 *               - newPassword
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "user@example.com"
 *               otp:
 *                 type: string
 *                 example: "123456"
 *               newPassword:
 *                 type: string
 *                 example: "newpassword123"
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Invalid OTP
 *       500:
 *         description: Server error
 */
router.post("/user/reset-password", uploads.none(), authController.resetUserPassword);

/**
 * @swagger
 * /api/auth/user/logout:
 *   post:
 *     summary: Logout User
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User logout successful
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post("/user/logout", authenticate, allowRoles("user"), authController.logoutUser);

module.exports = router;