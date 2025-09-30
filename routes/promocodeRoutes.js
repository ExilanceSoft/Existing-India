// // routes/promocodeRoutes.js
// const express = require("express");
// const router = express.Router();
// const authenticate = require("../middlewares/authenticate");
// const allowRoles = require("../middlewares/allowRoles");
// const promocodeController = require("../controllers/promocodeController");
// const uploads = require("../config/uploads");

// router.use(express.json());
// router.use(express.urlencoded({ extended: true }));

// /**
//  * @swagger
//  * /api/promocodes:
//  *   post:
//  *     tags: [Promocodes]
//  *     summary: Create a new promocode
//  *     description: Create a new promocode for a specific event
//  *     security:
//  *       - bearerAuth: []
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             required:
//  *               - code
//  *               - name
//  *               - type
//  *               - value
//  *               - eventId
//  *               - validFrom
//  *               - validTo
//  *             properties:
//  *               code:
//  *                 type: string
//  *                 example: "RUN25"
//  *               name:
//  *                 type: string
//  *                 example: "RunIndia Launch Promo"
//  *               type:
//  *                 type: string
//  *                 enum: [percentage, fixed_amount, free_shipping]
//  *                 example: "percentage"
//  *               value:
//  *                 type: number
//  *                 example: 25
//  *               eventId:
//  *                 type: string
//  *                 example: "64f312e214a9436e256a7bb2"
//  *               validFrom:
//  *                 type: string
//  *                 format: date-time
//  *                 example: "2025-08-01T00:00:00Z"
//  *               validTo:
//  *                 type: string
//  *                 format: date-time
//  *                 example: "2025-08-31T23:59:59Z"
//  *               minOrderValue:
//  *                 type: number
//  *                 example: 100
//  *               maxDiscount:
//  *                 type: number
//  *                 example: 50
//  *               usageLimit:
//  *                 type: number
//  *                 example: 100
//  *               userLimit:
//  *                 type: number
//  *                 example: 1
//  *               ticketTypes:
//  *                 type: string
//  *                 example: "64f765ebce4cceff59de8493,64f765ebce4cceff59de8494"
//  *               firstTimeUsersOnly:
//  *                 type: boolean
//  *                 example: true
//  *     responses:
//  *       201:
//  *         description: Promocode created successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/PromocodeResponse'
//  *       400:
//  *         description: Validation error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  *       403:
//  *         description: Unauthorized or inactive organizer
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  *       409:
//  *         description: Duplicate promocode
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  *       500:
//  *         description: Server error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  */
// router.post("/", authenticate, allowRoles("organizer"), uploads.none(), promocodeController.createPromocode);

// /**
//  * @swagger
//  * /api/promocodes:
//  *   get:
//  *     tags: [Promocodes]
//  *     summary: Get all race discount codes
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of promocodes
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: array
//  *               items:
//  *                 $ref: '#/components/schemas/Promocode'
//  */
// router.get("/", authenticate, allowRoles("organizer"), promocodeController.getMyPromocodes);

// /**
//  * @swagger
//  * /api/promocodes/{id}:
//  *   put:
//  *     tags: [Promocodes]
//  *     summary: Update a promocode
//  *     description: Update promocode details. Only the active organizer who created the promocode can update it.
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           pattern: '^[0-9a-fA-F]{24}$'
//  *         description: Valid MongoDB ObjectId of the promocode to update
//  *         example: "507f1f77bcf86cd799439011"
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               code:
//  *                 type: string
//  *                 minLength: 3
//  *                 maxLength: 20
//  *                 pattern: '^[A-Z0-9_]+$'
//  *                 description: Unique promocode string (uppercase letters, numbers and underscores only)
//  *                 example: "SUMMER20"
//  *               name:
//  *                 type: string
//  *                 minLength: 2
//  *                 example: "Summer Sale 2023"
//  *               type:
//  *                 type: string
//  *                 enum: [percentage, fixed_amount, free_shipping]
//  *                 example: "percentage"
//  *               value:
//  *                 type: number
//  *                 minimum: 0
//  *                 example: 15
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive, expired, used_up]
//  *                 example: "active"
//  *               validityFrom:
//  *                 type: string
//  *                 format: date-time
//  *                 description: Start date of promocode validity
//  *                 example: "2023-06-01T00:00:00Z"
//  *               validityTo:
//  *                 type: string
//  *                 format: date-time
//  *                 description: End date of promocode validity
//  *                 example: "2023-08-31T23:59:59Z"
//  *               minOrderValue:
//  *                 type: number
//  *                 minimum: 0
//  *                 description: Minimum order value required to use promocode
//  *                 example: 50
//  *               maxDiscount:
//  *                 type: number
//  *                 minimum: 0
//  *                 description: Maximum discount amount allowed
//  *                 example: 100
//  *               usageLimit:
//  *                 type: integer
//  *                 minimum: 1
//  *                 description: Maximum number of times promocode can be used
//  *                 example: 200
//  *               userLimit:
//  *                 type: integer
//  *                 minimum: 1
//  *                 description: Maximum uses per user
//  *                 example: 2
//  *               firstTimeUsersOnly:
//  *                 type: boolean
//  *                 description: Whether promocode is only for first-time users
//  *                 example: false
//  *     responses:
//  *       200:
//  *         description: Promocode updated successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Promocode'
//  *       400:
//  *         description: Validation error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Error'
//  *       403:
//  *         description: Unauthorized or organizer account not active
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Error'
//  *       404:
//  *         description: Promocode not found
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Error'
//  *       409:
//  *         description: Promocode already exists
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Error'
//  *       500:
//  *         description: Server error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Error'
//  */
// router.put("/:id", authenticate, allowRoles("organizer"), uploads.none(), promocodeController.updatePromocode);

// /**
//  * @swagger
//  * /api/promocodes/{id}:
//  *   delete:
//  *     tags: [Promocodes]
//  *     summary: Deactivate discount code
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *     responses:
//  *       200:
//  *         description: Promocode deactivated
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 message:
//  *                   type: string
//  *                   example: "Promocode deactivated"
//  */
// router.delete("/:id", authenticate, allowRoles("organizer"), promocodeController.deletePromocode);

// /**
//  * @swagger
//  * /api/promocodes/{id}:
//  *   get:
//  *     tags: [Promocodes]
//  *     summary: Get promocode details by ID
//  *     description: Retrieve detailed information about a specific promocode including enriched data like validity status and usage metrics
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           pattern: '^[0-9a-fA-F]{24}$'
//  *         description: Valid MongoDB ObjectId of the promocode
//  *         example: "507f1f77bcf86cd799439011"
//  *     responses:
//  *       200:
//  *         description: Successful operation
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/EnrichedPromocode'
//  *       400:
//  *         description: Invalid ID format
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Error'
//  *       403:
//  *         description: Unauthorized access or organizer account not active
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Error'
//  *       404:
//  *         description: Promocode not found
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Error'
//  *       500:
//  *         description: Server error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Error'
//  */
// router.get("/:id", authenticate, allowRoles("organizer"), promocodeController.getPromocodeById);

// // Admin Routes

// /**
//  * @swagger
//  * /api/promocodes/admin/all:
//  *   get:
//  *     tags: [Promocodes]
//  *     summary: Get all promocodes (Admin)
//  *     description: Fetch all promocodes from all organizers with full details
//  *     security:
//  *       - bearerAuth: []
//  *     responses:
//  *       200:
//  *         description: List of all promocodes
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 count:
//  *                   type: integer
//  *                   example: 5
//  *                 promocodes:
//  *                   type: array
//  *                   items:
//  *                     $ref: '#/components/schemas/Promocode'
//  *       500:
//  *         description: Server error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  */
// router.get("/admin/all", authenticate, allowRoles("admin"), promocodeController.getAllAdminPromocodes);

// /**
//  * @swagger
//  * /api/promocodes/admin/organizer/{organizerId}:
//  *   get:
//  *     tags: [Promocodes]
//  *     summary: Get promocodes by organizer ID (Admin)
//  *     description: Fetch all promocodes created by a specific organizer
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: organizerId
//  *         required: true
//  *         schema:
//  *           type: string
//  *           pattern: '^[0-9a-fA-F]{24}$'
//  *         description: Valid MongoDB ObjectId of the organizer
//  *         example: "64f312e214a9436e256a7bb2"
//  *     responses:
//  *       200:
//  *         description: Promocodes for the organizer
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 count:
//  *                   type: integer
//  *                   example: 3
//  *                 promocodes:
//  *                   type: array
//  *                   items:
//  *                     $ref: '#/components/schemas/Promocode'
//  *       400:
//  *         description: Invalid organizer ID
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  *       500:
//  *         description: Server error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  */
// router.get("/admin/organizer/:organizerId", authenticate, allowRoles("admin"), promocodeController.getAdminPromocodesByOrganizer);

// /**
//  * @swagger
//  * /api/promocodes/admin/event/{eventId}:
//  *   get:
//  *     tags: [Promocodes]
//  *     summary: Get promocodes by event ID (Admin)
//  *     description: Fetch all promocodes for a specific event
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: eventId
//  *         required: true
//  *         schema:
//  *           type: string
//  *           pattern: '^[0-9a-fA-F]{24}$'
//  *         description: Valid MongoDB ObjectId of the event
//  *         example: "64f312e214a9436e256a7bb3"
//  *     responses:
//  *       200:
//  *         description: Promocodes for the event
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 count:
//  *                   type: integer
//  *                   example: 2
//  *                 promocodes:
//  *                   type: array
//  *                   items:
//  *                     $ref: '#/components/schemas/Promocode'
//  *       400:
//  *         description: Invalid event ID
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  *       500:
//  *         description: Server error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  */
// router.get("/admin/event/:eventId", authenticate, allowRoles("admin"), promocodeController.getAdminPromocodesByEvent);

// /**
//  * @swagger
//  * /api/promocodes/admin/{id}:
//  *   get:
//  *     tags: [Promocodes]
//  *     summary: Get promocode details by ID (Admin)
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *           pattern: '^[0-9a-fA-F]{24}$'
//  *         description: Valid MongoDB ObjectId of the promocode
//  *         example: "507f1f77bcf86cd799439011"
//  *     responses:
//  *       200:
//  *         description: Promocode details
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/Promocode'
//  *       400:
//  *         description: Invalid ID format
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  *       404:
//  *         description: Promocode not found
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  *       500:
//  *         description: Server error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  */
// router.get("/admin/:id", authenticate, allowRoles("admin"), promocodeController.getAdminPromocodeById);

// /**
//  * @swagger
//  * /api/promocodes/admin/{id}:
//  *   put:
//  *     tags: [Promocodes]
//  *     summary: Update a promocode by ID (Admin)
//  *     description: Admin can update all fields of a promocode except eventId and organizerId.
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *         description: Promocode ID
//  *     requestBody:
//  *       required: true
//  *       content:
//  *         multipart/form-data:
//  *           schema:
//  *             type: object
//  *             properties:
//  *               code:
//  *                 type: string
//  *               name:
//  *                 type: string
//  *               type:
//  *                 type: string
//  *                 enum: [percentage, fixed_amount, free_shipping]
//  *               value:
//  *                 type: number
//  *               status:
//  *                 type: string
//  *                 enum: [active, inactive, expired, used_up]
//  *               restrictions:
//  *                 type: string
//  *                 description: JSON string { minOrderValue, maxDiscount, usageLimit, userLimit, ticketTypes, firstTimeUsersOnly }
//  *               validity:
//  *                 type: string
//  *                 description: JSON string { validFrom, validTo }
//  *     responses:
//  *       200:
//  *         description: Promocode updated successfully
//  *       400:
//  *         description: Validation failed
//  *       404:
//  *         description: Promocode not found
//  *     security:
//  *       - bearerAuth: []
//  */
// router.put("/admin/:id", authenticate, allowRoles("admin"), uploads.none(), promocodeController.updateAdminPromocodeById);

// /**
//  * @swagger
//  * /api/promocodes/admin/{id}:
//  *   delete:
//  *     tags: [Promocodes]
//  *     summary: Delete a promocode (Admin)
//  *     security:
//  *       - bearerAuth: []
//  *     parameters:
//  *       - in: path
//  *         name: id
//  *         required: true
//  *         schema:
//  *           type: string
//  *         description: Promocode ID to delete
//  *     responses:
//  *       200:
//  *         description: Promocode deleted successfully
//  *         content:
//  *           application/json:
//  *             schema:
//  *               type: object
//  *               properties:
//  *                 message:
//  *                   type: string
//  *                   example: "Promocode deleted successfully"
//  *       404:
//  *         description: Promocode not found
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  *       500:
//  *         description: Server error
//  *         content:
//  *           application/json:
//  *             schema:
//  *               $ref: '#/components/schemas/ErrorResponse'
//  */
// router.delete("/admin/:id", authenticate, allowRoles("admin"), promocodeController.deleteAdminPromocodeById);

// module.exports = router;