const express = require("express");
const router = express.Router();
const eventController = require("../controllers/eventController");
const statusController = require("../controllers/statusAutomationController");
const cronAuth = require("../middlewares/cronAuth");
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");
const upload = require("../middlewares/upload");
/**
 * @swagger
 * components:
 *   schemas:
 *     Event:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         organizerId:
 *           type: string
 *         title:
 *           type: string
 *         slug:
 *           type: string
 *         description:
 *           type: string
 *         shortDescription:
 *           type: string
 *         images:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               url:
 *                 type: string
 *               alt:
 *                 type: string
 *               isPrimary:
 *                 type: boolean
 *         dates:
 *           type: object
 *           properties:
 *             startDate:
 *               type: string
 *               format: date-time
 *             endDate:
 *               type: string
 *               format: date-time
 *             saleStartDate:
 *               type: string
 *               format: date-time
 *             saleEndDate:
 *               type: string
 *               format: date-time
 *             timezone:
 *               type: string
 *         location:
 *           type: object
 *           properties:
 *             name:
 *               type: string
 *             address:
 *               type: object
 *               properties:
 *                 street:
 *                   type: string
 *                 city:
 *                   type: string
 *                 state:
 *                   type: string
 *                 zipCode:
 *                   type: string
 *                 country:
 *                   type: string
 *             coordinates:
 *               type: object
 *               properties:
 *                 type:
 *                   type: string
 *                   enum: [Point]
 *                 coordinates:
 *                   type: array
 *                   items:
 *                     type: number
 *             venue:
 *               type: object
 *               properties:
 *                 name:
 *                   type: string
 *                 capacity:
 *                   type: number
 *                 amenities:
 *                   type: array
 *                   items:
 *                     type: string
 *         categories:
 *           type: array
 *           items:
 *             type: string
 *         tags:
 *           type: array
 *           items:
 *             type: string
 *         ageRestrictions:
 *           type: object
 *           properties:
 *             minAge:
 *               type: number
 *             maxAge:
 *               type: number
 *             requiresGuardian:
 *               type: boolean
 *         settings:
 *           type: object
 *           properties:
 *             visibility:
 *               type: string
 *               enum: [public, private, unlisted]
 *             requiresApproval:
 *               type: boolean
 *             maxTicketsPerUser:
 *               type: number
 *             transferable:
 *               type: boolean
 *             refundable:
 *               type: boolean
 *             cancellationPolicy:
 *               type: string
 *         seo:
 *           type: object
 *           properties:
 *             metaTitle:
 *               type: string
 *             metaDescription:
 *               type: string
 *             keywords:
 *               type: array
 *               items:
 *                 type: string
 *         organizer:
 *           type: object
 *           properties:
 *             name:
 *               type: string
 *             logo:
 *               type: string
 *             slug:
 *               type: string
 *         stats:
 *           type: object
 *           properties:
 *             totalTickets:
 *               type: number
 *             soldTickets:
 *               type: number
 *             availableTickets:
 *               type: number
 *             revenue:
 *               type: number
 *             views:
 *               type: number
 *             favorites:
 *               type: number
 *         status:
 *           type: string
 *           enum: [draft, inactive, awaiting, active, cancelled, completed, suspended, deleted]
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 * 
 *     EventCreate:
 *       type: object
 *       required:
 *         - title
 *         - dates
 *         - location
 *       properties:
 *         title:
 *           type: string
 *           example: "Annual Marathon 2024"
 *         slug:
 *           type: string
 *           example: "annual-marathon-2024"
 *         description:
 *           type: string
 *           example: "Join us for the biggest running event of the year!"
 *         shortDescription:
 *           type: string
 *           example: "Annual city marathon"
 *         dates:
 *           type: string
 *           example: '{"startDate": "2024-12-01T08:00:00Z", "endDate": "2024-12-01T18:00:00Z", "timezone": "UTC"}'
 *         location:
 *           type: string
 *           example: '{"name": "Central Park", "address": {"street": "123 Main St", "city": "New York", "state": "NY", "zipCode": "10001", "country": "USA"}, "coordinates": {"type": "Point", "coordinates": [-73.97, 40.77]}}'
 *         categories:
 *           type: string
 *           example: '["running", "marathon"]'
 *         tags:
 *           type: string
 *           example: '["sports", "fitness", "charity"]'
 *         ageRestrictions:
 *           type: string
 *           example: '{"minAge": 16, "requiresGuardian": true}'
 *         settings:
 *           type: string
 *           example: '{"visibility": "public", "maxTicketsPerUser": 5, "transferable": true}'
 *         seo:
 *           type: string
 *           example: '{"metaTitle": "Annual Marathon 2024", "metaDescription": "Join the biggest running event"}'
 *         status:
 *           type: string
 *           enum: [draft, active]
 *           example: "draft"
 *         images:
 *           type: array
 *           items:
 *             type: string
 *             format: binary
 * 
 *     EventUpdate:
 *       type: object
 *       properties:
 *         title:
 *           type: string
 *         slug:
 *           type: string
 *         description:
 *           type: string
 *         shortDescription:
 *           type: string
 *         dates:
 *           type: string
 *         location:
 *           type: string
 *         categories:
 *           type: string
 *         tags:
 *           type: string
 *         ageRestrictions:
 *           type: string
 *         settings:
 *           type: string
 *         seo:
 *           type: string
 *         status:
 *           type: string
 *         images:
 *           type: array
 *           items:
 *             type: string
 *             format: binary
 * 
 *     TicketType:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         eventId:
 *           type: string
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         category:
 *           type: string
 *           enum: [running, half-marathon, full-marathon, vip, student, wheelchair]
 *         pricing:
 *           type: object
 *           properties:
 *             basePrice:
 *               type: number
 *             currency:
 *               type: string
 *             fees:
 *               type: object
 *               properties:
 *                 serviceFee:
 *                   type: number
 *                 processingFee:
 *                   type: number
 *                 taxes:
 *                   type: number
 *                 shipping:
 *                   type: number
 *             totalPrice:
 *               type: number
 *             tierPricing:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   tier:
 *                     type: number
 *                   price:
 *                     type: number
 *                   quantity:
 *                     type: number
 *                   sold:
 *                     type: number
 *         availability:
 *           type: object
 *           properties:
 *             totalQuantity:
 *               type: number
 *             soldQuantity:
 *               type: number
 *             reservedQuantity:
 *               type: number
 *             availableQuantity:
 *               type: number
 *             salesStart:
 *               type: string
 *               format: date-time
 *             salesEnd:
 *               type: string
 *               format: date-time
 *             unlimitedQuantity:
 *               type: boolean
 *         restrictions:
 *           type: object
 *           properties:
 *             minQuantity:
 *               type: number
 *             maxQuantity:
 *               type: number
 *             requiresApproval:
 *               type: boolean
 *             hiddenUntilDate:
 *               type: string
 *               format: date-time
 *         benefits:
 *           type: array
 *           items:
 *             type: string
 *         customFields:
 *           type: array
 *           items:
 *             type: string
 *         status:
 *           type: string
 *           enum: [active, paused, sold_out, cancelled]
 *         sortOrder:
 *           type: number
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 * 
 *     TicketCreate:
 *       type: object
 *       required:
 *         - name
 *         - category
 *         - pricing
 *         - availability
 *       properties:
 *         name:
 *           type: string
 *           example: "Early Bird Ticket"
 *         description:
 *           type: string
 *           example: "Special early bird pricing"
 *         category:
 *           type: string
 *           enum: [running, half-marathon, full-marathon, vip, student, wheelchair]
 *           example: "running"
 *         pricing:
 *           type: string
 *           example: '{"basePrice": 50, "currency": "USD", "fees": {"serviceFee": 5, "processingFee": 2}}'
 *         availability:
 *           type: string
 *           example: '{"totalQuantity": 100, "salesStart": "2024-01-01T00:00:00Z", "salesEnd": "2024-11-30T23:59:59Z"}'
 *         restrictions:
 *           type: string
 *           example: '{"minQuantity": 1, "maxQuantity": 5}'
 *         benefits:
 *           type: string
 *           example: '["Free T-shirt", "Early access"]'
 *         customFields:
 *           type: string
 *           example: '["field1", "field2"]'
 *         status:
 *           type: string
 *           enum: [active, paused]
 *           example: "active"
 *         sortOrder:
 *           type: number
 *           example: 1
 * 
 *     TicketUpdate:
 *       type: object
 *       properties:
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         category:
 *           type: string
 *         pricing:
 *           type: string
 *         availability:
 *           type: string
 *         restrictions:
 *           type: string
 *         benefits:
 *           type: string
 *         customFields:
 *           type: string
 *         status:
 *           type: string
 *         sortOrder:
 *           type: number
 * 
 *     Ticket:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         eventId:
 *           type: string
 *         ticketTypeId:
 *           type: string
 *         userId:
 *           type: string
 *         ticketNumber:
 *           type: string
 *         qrCode:
 *           type: string
 *         barcode:
 *           type: string
 *         pricing:
 *           type: object
 *           properties:
 *             basePrice:
 *               type: number
 *             fees:
 *               type: number
 *             totalPrice:
 *               type: number
 *             currency:
 *               type: string
 *         attendee:
 *           type: object
 *           properties:
 *             firstName:
 *               type: string
 *             lastName:
 *               type: string
 *             email:
 *               type: string
 *             phone:
 *               type: string
 *             customFields:
 *               type: object
 *         event:
 *           type: object
 *           properties:
 *             title:
 *               type: string
 *             date:
 *               type: string
 *               format: date-time
 *             location:
 *               type: string
 *         ticketType:
 *           type: object
 *           properties:
 *             name:
 *               type: string
 *             description:
 *               type: string
 *         transfer:
 *           type: object
 *           properties:
 *             transferable:
 *               type: boolean
 *             transferHistory:
 *               type: array
 *               items:
 *                 type: object
 *         checkin:
 *           type: object
 *           properties:
 *             checkedIn:
 *               type: boolean
 *             checkedInAt:
 *               type: string
 *               format: date-time
 *             checkedInBy:
 *               type: string
 *             checkInLocation:
 *               type: string
 *         status:
 *           type: string
 *           enum: [active, cancelled, paused, sold_out, refunded, transferred, used]
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 * 
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 */

/**
 * @swagger
 * tags:
 *   - name: Events
 *     description: Event lifecycle management
 *   - name: Tickets
 *     description: Ticket type management
 *   - name: Admin
 *     description: Admin event management
 */

// -----------------------------
//  Event Routes
// -----------------------------
/**
 * @swagger
 * /api/events/create:
 *   post:
 *     tags: [Events]
 *     summary: Create new running event
 *     description: Create a new event with details, images, and settings
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - dates
 *               - location
 *             properties:
 *               title:
 *                 type: string
 *                 example: "Annual Marathon 2024"
 *               slug:
 *                 type: string
 *                 example: "annual-marathon-2024"
 *               description:
 *                 type: string
 *                 example: "Join us for the biggest running event of the year!"
 *               shortDescription:
 *                 type: string
 *                 example: "Annual city marathon"
 *               dates:
 *                 type: string
 *                 description: JSON string with startDate, endDate, timezone
 *                 example: '{"startDate": "2024-12-01T08:00:00Z", "endDate": "2024-12-01T18:00:00Z", "timezone": "UTC"}'
 *               location:
 *                 type: string
 *                 description: JSON string with address and coordinates
 *                 example: '{"name": "Central Park", "address": {"street": "123 Main St", "city": "New York", "state": "NY", "zipCode": "10001", "country": "USA"}, "coordinates": {"type": "Point", "coordinates": [-73.97, 40.77]}}'
 *               categories:
 *                 type: string
 *                 description: Category IDs as JSON array or comma-separated string
 *                 example: '["67d25981c80e5f4466ea873e", "67d25981c80e5f4466ea873f"]'
 *               tags:
 *                 type: string
 *                 example: '["sports", "fitness", "charity"]'
 *               ageRestrictions:
 *                 type: string
 *                 example: '{"minAge": 16, "requiresGuardian": true}'
 *               settings:
 *                 type: string
 *                 example: '{"visibility": "public", "maxTicketsPerUser": 5, "transferable": true}'
 *               seo:
 *                 type: string
 *                 example: '{"metaTitle": "Annual Marathon 2024", "metaDescription": "Join the biggest running event"}'
 *               status:
 *                 type: string
 *                 enum: [draft, active]
 *                 example: "draft"
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       201:
 *         description: Event created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 event:
 *                   $ref: '#/components/schemas/Event'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - organizer role required
 *       500:
 *         description: Server error
 */
router.post("/create", authenticate, allowRoles("organizer"), upload.array("images"), eventController.createEvent);

/**
 * @swagger
 * /api/events/admin/status/auto-update:
 *   post:
 *     tags: [Events]
 *     summary: Auto update event status based on time
 *     description: Admin endpoint to automatically update event statuses based on dates
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Status updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       500:
 *         description: Server error
 */
router.post("/admin/status/auto-update", authenticate, allowRoles("admin"), statusController.autoUpdateEventStatus);

/**
 * @swagger
 * /api/events/{eventId}:
 *   put:
 *     tags: [Events]
 *     summary: Update event details
 *     description: Update an existing event's details and images
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/EventUpdate'
 *     responses:
 *       200:
 *         description: Event updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Event'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - organizer role required
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.put("/:eventId", authenticate, allowRoles("organizer"), upload.array("images"), eventController.updateEventByOrganizer);

/**
 * @swagger
 * /api/events/{eventId}:
 *   delete:
 *     tags: [Events]
 *     summary: Soft delete event (mark as deleted)
 *     description: Mark an event as deleted (soft delete) by organizer
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Event deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - organizer role required
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.delete("/:eventId", authenticate, allowRoles("organizer"), eventController.deleteEventByOrganizer);

/**
 * @swagger
 * /api/events/my:
 *   get:
 *     tags: [Events]
 *     summary: Get organizer's events
 *     description: Retrieve all events for the current organizer
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Events retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 events:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - organizer role required
 *       500:
 *         description: Server error
 */
router.get("/my", authenticate, allowRoles("organizer"), eventController.getMyEvents);

// -----------------------------
// Ticket Type Routes
// -----------------------------

/**
 * @swagger
 * /api/events/{eventId}/tickets:
 *   post:
 *     tags: [Tickets]
 *     summary: Create ticket type for event
 *     description: Create a new ticket type for an event with pricing and availability
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/TicketCreate'
 *     responses:
 *       201:
 *         description: Ticket type created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 ticket:
 *                   $ref: '#/components/schemas/TicketType'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - organizer role required
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.post("/:eventId/tickets", authenticate, allowRoles("organizer"), upload.fields([]), eventController.createTicketType);

/**
 * @swagger
 * /api/events/{eventId}/tickets/{ticketId}:
 *   put:
 *     tags: [Tickets]
 *     summary: Update ticket type
 *     description: Update an existing ticket type
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *       - in: path
 *         name: ticketId
 *         required: true
 *         schema:
 *           type: string
 *         description: Ticket Type ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/TicketUpdate'
 *     responses:
 *       200:
 *         description: Ticket type updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 ticket:
 *                   $ref: '#/components/schemas/TicketType'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - organizer role required
 *       404:
 *         description: Ticket type not found
 *       500:
 *         description: Server error
 */
router.put("/:eventId/tickets/:ticketId", authenticate, allowRoles("organizer"), upload.fields([]), eventController.updateTicketType);

/**
 * @swagger
 * /api/events/{eventId}/tickets/{ticketId}:
 *   delete:
 *     tags: [Tickets]
 *     summary: Soft delete ticket type
 *     description: Mark a ticket type as cancelled (soft delete)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *       - in: path
 *         name: ticketId
 *         required: true
 *         schema:
 *           type: string
 *         description: Ticket Type ID
 *     responses:
 *       200:
 *         description: Ticket type deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 ticketId:
 *                   type: string
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - organizer role required
 *       404:
 *         description: Ticket type not found
 *       500:
 *         description: Server error
 */
router.delete("/:eventId/tickets/:ticketId", authenticate, allowRoles("organizer"), eventController.deleteTicketType);

/**
 * @swagger
 * /api/events/{eventId}/tickets:
 *   get:
 *     tags: [Tickets]
 *     summary: Get ticket types for event (Public)
 *     description: Retrieve all active ticket types for an event (public endpoint)
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Ticket types retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 event:
 *                   type: object
 *                   properties:
 *                     title:
 *                       type: string
 *                     startDate:
 *                       type: string
 *                       format: date-time
 *                     endDate:
 *                       type: string
 *                       format: date-time
 *                     location:
 *                       type: object
 *                 tickets:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/TicketType'
 *       400:
 *         description: Invalid Event ID
 *       404:
 *         description: Event not found or inactive
 *       500:
 *         description: Server error
 */
router.get("/:eventId/tickets", eventController.getTicketsForEvent);

/**
 * @swagger
 * /api/events/{eventId}/tickets/all:
 *   get:
 *     tags: [Tickets]
 *     summary: Get all ticket types for event (including cancelled)
 *     description: Retrieve all ticket types for an event regardless of status
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Ticket types retrieved successfully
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
 *                 event:
 *                   type: object
 *                   properties:
 *                     title:
 *                       type: string
 *                     slug:
 *                       type: string
 *                 tickets:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/TicketType'
 *       400:
 *         description: Invalid event ID
 *       403:
 *         description: Unauthorized access
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.get("/:eventId/tickets/all", authenticate, allowRoles("organizer"), eventController.getAllTicketTypesByOrganizer);

/**
 * @swagger
 * /api/events/{eventId}/tickets/{ticketId}:
 *   get:
 *     tags: [Tickets]
 *     summary: Get ticket type by ID
 *     description: Retrieve a single ticket type by its ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *       - in: path
 *         name: ticketId
 *         required: true
 *         schema:
 *           type: string
 *         description: Ticket Type ID
 *     responses:
 *       200:
 *         description: Ticket type retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 ticket:
 *                   $ref: '#/components/schemas/TicketType'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - organizer role required
 *       404:
 *         description: Ticket type not found
 *       500:
 *         description: Server error
 */
router.get("/:eventId/tickets/:ticketId", authenticate, allowRoles("organizer"), eventController.getTicketById);

/**
 * @swagger
 * /api/events/{eventId}/status/awaiting:
 *   post:
 *     tags: [Events]
 *     summary: Mark event as awaiting
 *     description: Organizer manually changes event status to awaiting
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Event status updated to awaiting
 *       400:
 *         description: Validation error
 *       403:
 *         description: Unauthorized
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.post("/:eventId/status/awaiting", authenticate, allowRoles("organizer"), statusController.markEventAsAwaiting);

// -----------------------------
//  Admin Event Management Routes
// -----------------------------

/**
 * @swagger
 * /api/events/admin:
 *   get:
 *     tags: [Admin]
 *     summary: List all events (Admin only)
 *     description: Retrieve all events with admin privileges
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Items per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by status
 *       - in: query
 *         name: organizerId
 *         schema:
 *           type: string
 *         description: Filter by organizer ID
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in title, description, or city
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           default: createdAt
 *         description: Sort field
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Events retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 count:
 *                   type: integer
 *                 total:
 *                   type: integer
 *                 page:
 *                   type: integer
 *                 totalPages:
 *                   type: integer
 *                 events:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       500:
 *         description: Server error
 */
router.get("/admin", authenticate, allowRoles("admin"), eventController.getAllEvents);

/**
 * @swagger
 * /api/events/admin/organizer/{organizerId}:
 *   get:
 *     tags: [Admin]
 *     summary: Get events by organizer (Admin only)
 *     description: Retrieve all events for a specific organizer
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizerId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organizer ID
 *     responses:
 *       200:
 *         description: Events retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 count:
 *                   type: integer
 *                 events:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *       400:
 *         description: Invalid Organizer ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       404:
 *         description: No events found for this organizer
 *       500:
 *         description: Server error
 */
router.get("/admin/organizer/:organizerId", authenticate, allowRoles("admin"), eventController.getEventsByOrganizer);

/**
 * @swagger
 * /api/events/admin/{eventId}:
 *   get:
 *     tags: [Admin]
 *     summary: Get event by ID (Admin only)
 *     description: Retrieve a specific event with admin privileges
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Event found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 event:
 *                   $ref: '#/components/schemas/Event'
 *       400:
 *         description: Invalid Event ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.get("/admin/:eventId", authenticate, allowRoles("admin"), eventController.getEventById);

/**
 * @swagger
 * /api/events/admin/{eventId}:
 *   put:
 *     tags: [Admin]
 *     summary: Update event details (Admin only)
 *     description: Admin update event details with full access
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/EventUpdate'
 *     responses:
 *       200:
 *         description: Event updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 event:
 *                   $ref: '#/components/schemas/Event'
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.put("/admin/:eventId", authenticate, allowRoles("admin"), upload.array("images"), eventController.updateEvent);

/**
 * @swagger
 * /api/events/admin/{eventId}:
 *   delete:
 *     tags: [Admin]
 *     summary: Soft delete event (Admin only)
 *     description: Admin soft delete an event
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Event soft deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 event:
 *                   $ref: '#/components/schemas/Event'
 *       400:
 *         description: Invalid Event ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.delete("/admin/:eventId", authenticate, allowRoles("admin"), eventController.softDeleteEvent);

// -----------------------------
// Public Event List (User Panel)
// -----------------------------



// -----------------------------
// Public Event List (User Panel)
// -----------------------------

/**
 * @swagger
 * /api/events/user/active-events:
 *   get:
 *     tags: [Events]
 *     summary: Get all active public events (User Panel)
 *     description: Returns all active events with public visibility for users
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *         description: Number of events per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for title, description, or city
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category
 *       - in: query
 *         name: city
 *         schema:
 *           type: string
 *         description: Filter by city
 *       - in: query
 *         name: state
 *         schema:
 *           type: string
 *         description: Filter by state
 *       - in: query
 *         name: tag
 *         schema:
 *           type: string
 *         description: Filter by tag
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [date, popular]
 *           default: date
 *         description: Sort option
 *     responses:
 *       200:
 *         description: List of public active events with pagination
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
 *                   example: 12
 *                 total:
 *                   type: integer
 *                   example: 120
 *                 page:
 *                   type: integer
 *                   example: 1
 *                 totalPages:
 *                   type: integer
 *                   example: 10
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Event'
 *       500:
 *         description: Server error
 */
router.get("/user/active-events", eventController.getAllActiveEvents);

// -----------------------------
// Ticket Routes (User Panel)
// -----------------------------

/**
 * @swagger
 * /api/events/{eventId}/tickets/create:
 *   post:
 *     tags: [Tickets]
 *     summary: Create ticket (User Side)
 *     description: Create a ticket for an event with QR code generation
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - ticketTypeId
 *               - firstName
 *               - lastName
 *               - email
 *               - basePrice
 *               - totalPrice
 *             properties:
 *               ticketTypeId:
 *                 type: string
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               basePrice:
 *                 type: number
 *               fees:
 *                 type: number
 *               totalPrice:
 *                 type: number
 *               currency:
 *                 type: string
 *     responses:
 *       201:
 *         description: Ticket created successfully
 *       400:
 *         description: Missing or invalid fields
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - user role required
 *       500:
 *         description: Server error
 */
router.post("/:eventId/tickets/create", authenticate, allowRoles("user"), upload.fields([]), eventController.createTicket);

// -----------------------------
// Ticket Routes (Admin Panel)
// -----------------------------

/**
 * @swagger
 * /api/events/admin/tickets/types/show-all:
 *   get:
 *     tags: [Admin]
 *     summary: Get all ticket types (Admin)
 *     description: Retrieve all ticket types with pagination and filtering
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Items per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, paused, sold_out, cancelled]
 *         description: Filter by status
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [running, half-marathon, full-marathon, vip, student, wheelchair]
 *         description: Filter by category
 *       - in: query
 *         name: eventId
 *         schema:
 *           type: string
 *         description: Filter by event ID
 *       - in: query
 *         name: organizerId
 *         schema:
 *           type: string
 *         description: Filter by organizer ID
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in name and description
 *     responses:
 *       200:
 *         description: Ticket types retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       500:
 *         description: Server error
 */
router.get("/admin/tickets/types/show-all", authenticate, allowRoles("admin"), eventController.getAllTicketTypesByAdmin);

/**
 * @swagger
 * /api/events/admin/tickets/organizer/{organizerId}:
 *   get:
 *     tags: [Admin]
 *     summary: Get ticket types by organizer (Admin)
 *     description: Retrieve ticket types for a specific organizer
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: organizerId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organizer ID
 *     responses:
 *       200:
 *         description: Ticket types retrieved successfully
 *       400:
 *         description: Invalid organizer ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       404:
 *         description: Organizer not found
 *       500:
 *         description: Server error
 */
router.get("/admin/tickets/organizer/:organizerId", authenticate, allowRoles("admin"), eventController.getTicketTypesOrganizerByAdmin);

/**
 * @swagger
 * /api/events/admin/tickets/event/{eventId}:
 *   get:
 *     tags: [Admin]
 *     summary: Get ticket types by event (Admin)
 *     description: Retrieve ticket types for a specific event
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *         description: Event ID
 *     responses:
 *       200:
 *         description: Ticket types retrieved successfully
 *       400:
 *         description: Invalid event ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       404:
 *         description: Event not found
 *       500:
 *         description: Server error
 */
router.get("/admin/tickets/event/:eventId", authenticate, allowRoles("admin"), eventController.getTicketTypesEventByAdmin);

/**
 * @swagger
 * /api/events/admin/tickets/types/{ticketId}:
 *   put:
 *     tags: [Admin]
 *     summary: Update ticket type (Admin)
 *     description: Admin update ticket type details
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticketId
 *         required: true
 *         schema:
 *           type: string
 *         description: Ticket Type ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/TicketUpdate'
 *     responses:
 *       200:
 *         description: Ticket type updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       404:
 *         description: Ticket type not found
 *       500:
 *         description: Server error
 */
router.put("/admin/tickets/types/:ticketId", authenticate, allowRoles("admin"), upload.fields([]), eventController.updateTicketTypeByAdmin);

/**
 * @swagger
 * /api/events/admin/tickets/types/{ticketId}:
 *   delete:
 *     tags: [Admin]
 *     summary: Delete ticket type (Admin)
 *     description: Admin soft delete a ticket type
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticketId
 *         required: true
 *         schema:
 *           type: string
 *         description: Ticket Type ID
 *     responses:
 *       200:
 *         description: Ticket type deleted successfully
 *       400:
 *         description: Invalid ticket ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       404:
 *         description: Ticket type not found
 *       500:
 *         description: Server error
 */
router.delete("/admin/tickets/types/:ticketId", authenticate, allowRoles("admin"), eventController.deleteTicketTypeByAdmin);

/**
 * @swagger
 * /api/events/admin/tickets/types/{ticketId}:
 *   get:
 *     tags: [Admin]
 *     summary: Get ticket type by ID (Admin)
 *     description: Retrieve detailed ticket type information
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: ticketId
 *         required: true
 *         schema:
 *           type: string
 *         description: Ticket Type ID
 *     responses:
 *       200:
 *         description: Ticket type retrieved successfully
 *       400:
 *         description: Invalid ticket ID
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin role required
 *       404:
 *         description: Ticket type not found
 *       500:
 *         description: Server error
 */
router.get("/admin/tickets/types/:ticketId", authenticate, allowRoles("admin"), eventController.getTicketTypeByIdByAdmin);
module.exports = router;