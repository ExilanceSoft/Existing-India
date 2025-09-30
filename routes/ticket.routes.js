const express = require("express");
const router = express.Router();
const ticketController = require("../controllers/ticket.controller");
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");
/**
 * @swagger
 * tags:
 *   name: Tickets
 *   description: Ticket management
 */
/**
 * @swagger
 * /api/tickets/my:
 *   get:
 *     summary: Get all tickets of logged-in user
 *     tags: [Tickets]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user tickets
 */
router.get("/my", authenticate, allowRoles("user", "organizer", "admin"), ticketController.getMyTickets);

/**
 * @swagger
 * /api/tickets/{id}:
 *   get:
 *     summary: Get ticket by ID
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "65123abc456def7890123456"
 *     responses:
 *       200:
 *         description: Ticket details
 */
router.get("/:id", authenticate, allowRoles("user", "organizer", "admin"), ticketController.getTicketById);
/**
 * @swagger
 * /api/tickets/{id}/checkin:
 *   patch:
 *     summary: Check-in a ticket
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "65123abc456def7890123456"
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               location:
 *                 type: string
 *                 example: "Main Gate"
 *     responses:
 *       200:
 *         description: Ticket checked in successfully
 */
router.patch("/:id/checkin", authenticate, allowRoles("user", "organizer", "admin"), ticketController.checkInTicket);
/**
 * @swagger
 * /api/tickets/{id}/transfer:
 *   patch:
 *     summary: Transfer ticket to another user
 *     tags: [Tickets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "65123abc456def7890123456"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [toUserId]
 *             properties:
 *               toUserId:
 *                 type: string
 *                 example: "65123abc456def7890129988"
 *               reason:
 *                 type: string
 *                 example: "Gift from friend"
 *     responses:
 *       200:
 *         description: Ticket transferred successfully
 */
router.patch("/:id/transfer", authenticate, allowRoles("user", "organizer", "admin"), ticketController.transferTicket);
module.exports = router;
