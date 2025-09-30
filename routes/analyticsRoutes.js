const express = require("express");
const router = express.Router();
const multer = require("multer");
const upload = multer();

const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");
const controller = require("../controllers/analyticsController");

/**
 * @swagger
 * tags:
 *   name: Analytics
 *   description: Event analytics management
 */

/**
 * @swagger
 * /api/analytics:
 *   post:
 *     summary: Create analytics record
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AnalyticsCreate'
 *     responses:
 *       201:
 *         description: Analytics created successfully
 *       400:
 *         description: Validation error
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.post("/", authenticate, allowRoles("organizer"), upload.none(), controller.createAnalytics);

/**
 * @swagger
 * /api/analytics:
 *   get:
 *     summary: Get analytics data
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: eventId
 *         schema:
 *           type: string
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Analytics data retrieved
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get("/", authenticate, allowRoles("organizer"), controller.getAnalytics);

/**
 * @swagger
 * /api/analytics/organizer/analytics:
 *   get:
 *     summary: Get organizer analytics
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Organizer analytics retrieved
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/organizer/analytics', authenticate,allowRoles("organizer"), controller.getOrganizerAnalytics);

/**
 * @swagger
 * /api/analytics/{analyticsId}:
 *   put:
 *     summary: Update analytics record
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: analyticsId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AnalyticsUpdate'
 *     responses:
 *       200:
 *         description: Analytics updated successfully
 *       404:
 *         description: Analytics not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.put("/:analyticsId", authenticate, allowRoles("organizer"), upload.none(), controller.updateAnalytics);

/**
 * @swagger
 * /api/analytics/{analyticsId}:
 *   delete:
 *     summary: Delete analytics record
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: analyticsId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Analytics deleted successfully
 *       404:
 *         description: Analytics not found
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.delete("/:analyticsId", authenticate, allowRoles("organizer"), controller.deleteAnalytics);

module.exports = router;