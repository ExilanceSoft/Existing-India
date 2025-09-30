const express = require("express");
const router = express.Router();
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");
const userController = require("../controllers/userController");
const uploads = require("../config/uploads");

/**
 * @swagger
 * /api/users/me:
 *   get:
 *     tags: [Users]
 *     summary: Get logged-in user's profile
 *     description: Returns the profile details of the authenticated user.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully retrieved user profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 profile:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Forbidden - user role required
 *       500:
 *         description: Server error
 */
router.get("/me", authenticate, allowRoles("user"), userController.getUserProfile);

/**
 * @swagger
 * /api/users/me:
 *   put:
 *     tags: [Users]
 *     summary: Update logged-in user's profile
 *     description: Allows an authenticated user to update their profile details, including name, contact, address, preferences, and avatar.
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
 *               lastName:
 *                 type: string
 *               phone:
 *                 type: string
 *               dateOfBirth:
 *                 type: string
 *                 format: date
 *               street:
 *                 type: string
 *               city:
 *                 type: string
 *               state:
 *                 type: string
 *               zipCode:
 *                 type: string
 *               country:
 *                 type: string
 *               newsletter:
 *                 type: boolean
 *               eventReminders:
 *                 type: boolean
 *               promotionalEmails:
 *                 type: boolean
 *               avatar:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Profile updated successfully."
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       403:
 *         description: Forbidden - user role required
 *       500:
 *         description: Server error
 */
router.put("/me", authenticate, allowRoles("user"), uploads.fields([{ name: "avatar", maxCount: 1 }]), userController.updateUserProfile);

module.exports = router;