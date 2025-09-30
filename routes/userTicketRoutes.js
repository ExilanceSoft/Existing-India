// routes/userTicketRoutes.js
const express = require("express");
const router = express.Router();
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");
const upload = require("multer")().none();
const eventController = require("../controllers/eventController");
const orderController = require("../controllers/orderController");
const customFormController = require("../controllers/customFormController");
/**
 * @swagger
 * tags:
 *   - name: User Events
 *     description: User event and ticket management
 */
/**
 * @swagger
 * /api/user/events:
 *   get:
 *     summary: Get all active public events
 *     tags: [User Events]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of active public events
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 5
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *       500:
 *         description: Server error
 */
router.get(
  "/events",
  authenticate,
  allowRoles("user"),
  eventController.getAllActiveEvents
);
/**
 * @swagger
 * /api/user/events/{eventId}/tickets:
 *   get:
 *     summary: Get ticket types for a selected event
 *     tags: [User Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the event
 *     responses:
 *       200:
 *         description: List of ticket types for the event
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 event:
 *                   $ref: '#/components/schemas/EventBasic'
 *                 tickets:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/TicketType'
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.get(
  "/events/:eventId/tickets",
  authenticate,
  allowRoles("user"),
  eventController.getTicketsForEvent
);

/**
 * @swagger
 * /api/user/events/{eventId}/forms:
 *   get:
 *     summary: Get custom forms for the selected event
 *     tags: [User Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the event to fetch forms for
 *     responses:
 *       200:
 *         description: List of custom forms for the event
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 2
 *                 forms:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CustomForm'
 *       400:
 *         description: Invalid event ID
 *       404:
 *         description: Event not found or no forms available
 *       500:
 *         description: Server error
 */
router.get(
  "/events/:eventId/forms",
  authenticate,
  allowRoles("user"),
  customFormController.getFormsForEventUser
);

// /**
//  * @swagger
//  * /api/user/events/{eventId}/tickets/create:
//  *   post:
//  *     summary: Create a single ticket (manual order)
//  *     tags: [User Events]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: eventId
//  *         required: true
//  *         schema:
//  *           type: string
//  *         description: ID of the event
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             $ref: '#/components/schemas/CreateTicketRequest'
//  *     responses:
//  *       201:
//  *         description: Ticket created successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 success:
//  *                   type: boolean
//  *                   example: true
//  *                 message:
//  *                   type: string
//  *                   example: "Ticket created successfully"
//  *                 order:
//  *                   $ref: '#/components/schemas/Order'
//  *                 ticket:
//  *                   $ref: '#/components/schemas/Ticket'
//  *       400:
//  *         description: Bad request (missing fields or invalid data)
//  *       500:
//  *         description: Server error
//  */
// router.post(
//   "/events/:eventId/tickets/create",
//   authenticate,
//   allowRoles("user"),
//   upload,
//   orderController.createTicket
// );

// /**
//  * @swagger
//  * /api/user/events/{eventId}/order:
//  *   post:
//  *     summary: Create a multi-ticket order
//  *     tags: [User Events]
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: eventId
//  *         required: true
//  *         schema:
//  *           type: string
//  *         description: ID of the event
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         application/json:
//  *           schema:
//  *             $ref: '#/components/schemas/CreateOrderRequest'
//  *     responses:
//  *       201:
//  *         description: Order created successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 success:
//  *                   type: boolean
//  *                   example: true
//  *                 message:
//  *                   type: string
//  *                   example: "Order created successfully"
//  *                 order:
//  *                   $ref: '#/components/schemas/Order'
//  *                 tickets:
//  *                   type: array
//  *                   items:
//  *                     $ref: '#/components/schemas/Ticket'
//  *       400:
//  *         description: Bad request (missing fields or invalid data)
//  *       500:
//  *         description: Server error
//  */
// router.post(
//   "/events/:eventId/order",
//   authenticate,
//   allowRoles("user"),
//   upload,
//   orderController.createOrderWithTickets
// );

module.exports = router;
