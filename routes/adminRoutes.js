// routes/adminRoutes.js

const express = require("express");
const router = express.Router();
const upload = require("../middlewares/upload");
const adminController = require("../controllers/adminController");
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");
const uploads = require("../config/uploads");

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Admin management endpoints
 */

/**
 * @swagger
 * /api/admin/me:
 *   get:
 *     summary: Get admin profile
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 profile:
 *                   $ref: '#/components/schemas/AdminProfile'
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get(
  "/me",
  authenticate,
  allowRoles("admin"),
  adminController.getAdminProfile
);

/**
 * @swagger
 * /api/admin/me:
 *   put:
 *     summary: Update admin profile
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: John
 *               lastName:
 *                 type: string
 *                 example: Doe
 *               phone:
 *                 type: string
 *                 example: "+911234567890"
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *                 example: "1990-01-01"
 *               street:
 *                 type: string
 *                 example: "123 Main St"
 *               city:
 *                 type: string
 *                 example: Mumbai
 *               state:
 *                 type: string
 *                 example: Maharashtra
 *               zipCode:
 *                 type: string
 *                 example: "400001"
 *               country:
 *                 type: string
 *                 example: India
 *               newsletter:
 *                 type: boolean
 *                 example: true
 *               eventReminders:
 *                 type: boolean
 *                 example: false
 *               promotionalEmails:
 *                 type: boolean
 *                 example: true
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Admin profile updated successfully
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.put(
  "/me",
  authenticate,
  allowRoles("admin"),
  uploads.single("avatar"),
  adminController.updateAdminProfile
);

// -----------------------------
// Admin User Management Routes
// -----------------------------

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: Get all users (approved & non-approved)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, active, suspended, deleted]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get(
  "/users",
  authenticate,
  allowRoles("admin"),
  adminController.getAllUsers
);

/**
 * @swagger
 * /api/admin/users/{userId}:
 *   get:
 *     summary: Get single user
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User details retrieved
 *       404:
 *         description: User not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get(
  "/users/:userId",
  authenticate,
  allowRoles("admin"),
  adminController.getSingleUser
);

/**
 * @swagger
 * /api/admin/users/{userId}:
 *   put:
 *     summary: Edit user profile
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [pending, active, suspended, deleted]
 *               roles:
 *                 type: string
 *               profile:
 *                 type: string
 *               auth:
 *                 type: string
 *               address:
 *                 type: string
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: User updated successfully
 *       404:
 *         description: User not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.put(
  "/users/:userId",
  authenticate,
  allowRoles("admin"),
  uploads.fields([
    { name: "avatar", maxCount: 1 }
  ]),
  adminController.updateUserDetailsByAdmin
);

/**
 * @swagger
 * /api/admin/users/{userId}:
 *   delete:
 *     summary: Soft delete user (status = deleted)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User soft deleted
 *       404:
 *         description: User not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.delete(
  "/users/:userId",
  authenticate,
  allowRoles("admin"),
  adminController.deleteUser
);

/**
 * @swagger
 * /api/admin/users/{userId}/status:
 *   put:
 *     summary: Update user status (active/suspended/deleted)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [active, suspended, deleted]
 *     responses:
 *       200:
 *         description: User status updated
 *       404:
 *         description: User not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.put(
  "/users/:userId/status",
  authenticate,
  allowRoles("admin"),
  upload.none(),
  adminController.updateUserStatus
);

/**
 * @swagger
 * /api/admin/users/{userId}/approval:
 *   put:
 *     summary: Approve or reject user (controls login)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isApproved
 *             properties:
 *               isApproved:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: User approval status updated
 *       404:
 *         description: User not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.put(
  "/users/:userId/approval",
  authenticate,
  allowRoles("admin"),
  upload.none(),
  adminController.updateUserApprovalStatus
);

// -----------------------------
// 🔒 Admin Organizer Management Routes
// -----------------------------

/**
 * @swagger
 * /api/admin/organizers:
 *   get:
 *     summary: Get all organizers
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *       - in: query
 *         name: organizerId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Organizers retrieved successfully
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get(
  "/organizers",
  authenticate,
  allowRoles("admin"),
  upload.none(),
  adminController.getAllOrganizers
);

/**
 * @swagger
 * /api/admin/organizers/{organizerId}/approve:
 *   put:
 *     summary: Approve or Reject organizer
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizerId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isApproved
 *             properties:
 *               isApproved:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Organizer approval status updated
 *       404:
 *         description: Organizer not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.put(
  "/organizers/:organizerId/approve",
  authenticate,
  allowRoles("admin"),
  upload.none(),
  adminController.approveRejectOrganizer
);

/**
 * @swagger
 * /api/admin/organizers/{userId}/status:
 *   put:
 *     summary: Toggle organizer status (active/pending)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Organizer status toggled
 *       404:
 *         description: Organizer not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.put(
  "/organizers/:userId/status",
  authenticate,
  allowRoles("admin"),
  upload.none(),
  adminController.toggleOrganizerStatus
);

/**
 * @swagger
 * /api/admin/organizers/{organizerId}/kyc/upload:
 *   post:
 *     summary: Admin uploads organizer's KYC docs
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizerId
 *         required: true
 *         schema:
 *           type: string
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
 *         description: KYC documents uploaded successfully
 *       404:
 *         description: Organizer not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.post('/organizers/:organizerId/kyc/upload', 
  authenticate,
  allowRoles("admin"),
  upload.array('documents'),
  adminController.adminUploadKYC);

/**
 * @swagger
 * /api/admin/organizers/{organizerId}:
 *   put:
 *     summary: Update organizer details by admin
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizerId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               organizationName:
 *                 type: string
 *               description:
 *                 type: string
 *               contactEmail:
 *                 type: string
 *               contactPhone:
 *                 type: string
 *               website:
 *                 type: string
 *               facebook:
 *                 type: string
 *               twitter:
 *                 type: string
 *               instagram:
 *                 type: string
 *               street:
 *                 type: string
 *               city:
 *                 type: string
 *               state:
 *                 type: string
 *               pincode:
 *                 type: string
 *               country:
 *                 type: string
 *               primaryColor:
 *                 type: string
 *               secondaryColor:
 *                 type: string
 *               verificationStatus:
 *                 type: string
 *                 enum: [pending, verified, rejected]
 *               accountHolderName:
 *                 type: string
 *               accountNumber:
 *                 type: string
 *               routingNumber:
 *                 type: string
 *               paymentProcessorId:
 *                 type: string
 *               autoApproveRefunds:
 *                 type: boolean
 *               defaultRefundPolicy:
 *                 type: string
 *               timezone:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [active, pending, suspended, deleted]
 *               logo:
 *                 type: string
 *                 format: binary
 *               banner:
 *                 type: string
 *                 format: binary
 *               avatar:
 *                 type: string
 *                 format: binary
 *               documents:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: Organizer updated successfully
 *       404:
 *         description: Organizer not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.put('/organizers/:organizerId', 
  uploads.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'banner', maxCount: 1 },
    { name: 'avatar', maxCount: 1 },
    { name: 'documents', maxCount: 5 }
  ]),
  adminController.updateOrganizerByAdmin
);

/**
 * @swagger
 * /api/admin/organizers/{organizerId}:
 *   delete:
 *     summary: Soft delete organizer by admin
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Organizer soft deleted
 *       404:
 *         description: Organizer not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.delete(
  "/organizers/:organizerId",
  authenticate,
  allowRoles("admin"),
  adminController.softDeleteOrganizer
);

/**
 * @swagger
 * /api/admin/organizers/{organizerId}:
 *   get:
 *     summary: Admin fetches full organizer details by id
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Organizer details retrieved
 *       404:
 *         description: Organizer not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get(
  "/organizers/:organizerId",
  authenticate,
  allowRoles("admin"),
  adminController.getOrganizerById
);

/**
 * @swagger
 * /api/admin/organizers/{organizerId}/full:
 *   put:
 *     summary: Admin updates organizer full profile
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizerId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/OrganizerProfileUpdate'
 *     responses:
 *       200:
 *         description: Organizer profile updated successfully
 *       404:
 *         description: Organizer not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.put(
  "/organizers/:organizerId/full",
  authenticate,
  allowRoles("admin"),
  uploads.fields([
    { name: "logo", maxCount: 1 },
    { name: "banner", maxCount: 1 },
    { name: "avatar", maxCount: 1 },
    { name: "documents", maxCount: 5 }
  ]),
  adminController.updateOrganizerFullProfileByAdmin
);

module.exports = router;