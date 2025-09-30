const express = require('express');
const router = express.Router();
const ticketTypeController = require('../controllers/ticketType.controller');

/**
 * @swagger
 * tags:
 *   name: TicketType
 *   description: Ticket type management
 */

/**
 * @swagger
 * /api/ticket-types:
 *   post:
 *     summary: Create a new ticket type
 *     tags: [TicketType]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               eventId:
 *                 type: string
 *                 example: "64f0c8a7d3e2b5b123456789"
 *               name:
 *                 type: string
 *                 example: "General Admission"
 *               description:
 *                 type: string
 *                 example: "Access to all general areas of the festival"
 *               category:
 *                 type: string
 *                 enum: [general, vip, early_bird, group]
 *                 example: "general"
 *               pricing:
 *                 type: object
 *                 properties:
 *                   basePrice: { type: number, example: 75 }
 *                   currency: { type: string, example: "USD" }
 *                   fees:
 *                     type: object
 *                     properties:
 *                       serviceFee: { type: number, example: 5.5 }
 *                       processingFee: { type: number, example: 2.5 }
 *                       taxes: { type: number, example: 6.75 }
 *                   tierPricing:
 *                     type: array
 *                     items:
 *                       type: object
 *                       properties:
 *                         tier: { type: number, example: 1 }
 *                         price: { type: number, example: 65 }
 *                         quantity: { type: number, example: 1000 }
 *                         sold: { type: number, example: 100 }
 *               availability:
 *                 type: object
 *                 properties:
 *                   totalQuantity: { type: number, example: 5000 }
 *                   soldQuantity: { type: number, example: 2500 }
 *                   reservedQuantity: { type: number, example: 100 }
 *                   salesStart: { type: string, format: date-time, example: "2024-03-01T00:00:00Z" }
 *                   salesEnd: { type: string, format: date-time, example: "2024-07-15T12:00:00Z" }
 *                   unlimitedQuantity: { type: boolean, example: false }
 *               restrictions:
 *                 type: object
 *                 properties:
 *                   minQuantity: { type: number, example: 1 }
 *                   maxQuantity: { type: number, example: 8 }
 *                   requiresApproval: { type: boolean, example: false }
 *                   hiddenUntilDate: { type: string, format: date-time, example: null }
 *               benefits:
 *                 type: array
 *                 items: { type: string, example: "Festival access" }
 *               customForms:
 *                 type: array
 *                 items:
 *                   type: string
 *                   description: ObjectId of a CustomForm
 *                   example: "6502c3b2d3e2b5b123456789"
 *             required:
 *               - eventId
 *               - name
 *               - pricing
 *               - availability
 *     responses:
 *       201:
 *         description: Ticket type created successfully
 */
router.post('/', ticketTypeController.createTicketType);

/**
 * @swagger
 * /api/ticket-types/event/{eventId}:
 *   get:
 *     summary: Get all ticket types for an event
 *     tags: [TicketType]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *           example: "64f0c8a7d3e2b5b123456789"
 *     responses:
 *       200:
 *         description: List of ticket types
 */
router.get('/event/:eventId', ticketTypeController.getTicketTypesByEvent);

/**
 * @swagger
 * /api/ticket-types/{id}:
 *   get:
 *     summary: Get ticket type by ID
 *     tags: [TicketType]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "6501c9b2d3e2b5b123456789"
 *     responses:
 *       200:
 *         description: Ticket type details
 */
router.get('/:id', ticketTypeController.getTicketTypeById);

/**
 * @swagger
 * /api/ticket-types/{id}:
 *   put:
 *     summary: Update a ticket type
 *     tags: [TicketType]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "6501c9b2d3e2b5b123456789"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TicketType'
 *     responses:
 *       200:
 *         description: Ticket type updated successfully
 */
router.put('/:id', ticketTypeController.updateTicketType);

/**
 * @swagger
 * /api/ticket-types/{id}:
 *   delete:
 *     summary: Delete a ticket type
 *     tags: [TicketType]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "6501c9b2d3e2b5b123456789"
 *     responses:
 *       200:
 *         description: Ticket type deleted successfully
 */
router.delete('/:id', ticketTypeController.deleteTicketType);
/**
 * @swagger
 * /api/ticket-types/{id}/status:
 *   patch:
 *     summary: Change ticket type status
 *     tags: [TicketType]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "6501c9b2d3e2b5b123456789"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [active, paused, sold_out, cancelled]
 *                 example: "sold_out"
 *     responses:
 *       200:
 *         description: Ticket type status updated successfully
 */
router.patch('/:id/status', ticketTypeController.updateTicketTypeStatus);

module.exports = router;
