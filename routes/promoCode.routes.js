const express = require("express");
const router = express.Router();
const promoCodeController = require("../controllers/promoCode.controller");
const allowRoles = require("../middlewares/allowRoles");
const authenticate = require("../middlewares/authenticate");
/**
 * @swagger
 * tags:
 *   name: PromoCode
 *   description: Promo code management
 */

/**
 * @swagger
 * /api/promo-codes:
 *   post:
 *     summary: Create a new promo code
 *     tags: [PromoCode]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               code: { type: string, example: "EARLYBIRD10" }
 *               eventId: { type: string, example: "68d38cf8b22600c0db5c4f33" }
 *               organizerId: { type: string, example: "64f0c8a7d3e2b5b987654321" }
 *               name: { type: string, example: "Early Bird 10% Discount" }
 *               type: { type: string, enum: [percentage, fixed_amount, free_shipping], example: "percentage" }
 *               value: { type: number, example: 10 }
 *               restrictions:
 *                 type: object
 *                 properties:
 *                   minOrderValue: { type: number, example: 50 }
 *                   maxDiscount: { type: number, example: 25 }
 *                   usageLimit: { type: number, example: 100 }
 *                   usageCount: { type: number, example: 0 }
 *                   userLimit: { type: number, example: 1 }
 *                   ticketTypes:
 *                     type: array
 *                     items: { type: string, example: "68da3ebaeb1030e193e35f5f" }
 *                   firstTimeUsersOnly: { type: boolean, example: true }
 *               validity:
 *                 type: object
 *                 properties:
 *                   validFrom: { type: string, format: date-time, example: "2024-02-01T00:00:00Z" }
 *                   validTo: { type: string, format: date-time, example: "2024-03-31T23:59:59Z" }
 *               status: { type: string, enum: [active, inactive, expired, used_up], example: "active" }
 *     responses:
 *       201:
 *         description: Promo code created successfully
 */
router.post("/", authenticate, allowRoles("organizer","admin"), promoCodeController.createPromoCode);

/**
 * @swagger
 * /api/promo-codes/event/{eventId}:
 *   get:
 *     summary: Get all promo codes for an event
 *     tags: [PromoCode]
 *     parameters:
 *       - in: path
 *         name: eventId
 *         required: true
 *         schema:
 *           type: string
 *           example: "68d38cf8b22600c0db5c4f33"
 *     responses:
 *       200:
 *         description: List of promo codes
 */
router.get("/event/:eventId", authenticate, promoCodeController.getPromoCodesByEvent);

/**
 * @swagger
 * /api/promo-codes/{id}:
 *   get:
 *     summary: Get promo code by ID
 *     tags: [PromoCode]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "64f0c8a7d3e2b5b123456789"
 *     responses:
 *       200:
 *         description: Promo code details
 */
router.get("/:id", authenticate,allowRoles("organizer","admin","user"), promoCodeController.getPromoCodeById);

/**
 * @swagger
 * /api/promo-codes/{id}:
 *   put:
 *     summary: Update a promo code
 *     tags: [PromoCode]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "64f0c8a7d3e2b5b123456789"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PromoCode'
 *     responses:
 *       200:
 *         description: Promo code updated
 */
router.put("/:id", authenticate,allowRoles("organizer","admin","user"), promoCodeController.updatePromoCode);

/**
 * @swagger
 * /api/promo-codes/{id}:
 *   delete:
 *     summary: Delete a promo code
 *     tags: [PromoCode]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "64f0c8a7d3e2b5b123456789"
 *     responses:
 *       200:
 *         description: Promo code deleted
 */
router.delete("/:id", authenticate,allowRoles("organizer","admin","user"), promoCodeController.deletePromoCode);

/**
 * @swagger
 * /api/promo-codes/{id}/status:
 *   patch:
 *     summary: Update promo code status
 *     tags: [PromoCode]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           example: "64f0c8a7d3e2b5b123456789"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [active, inactive, expired, used_up]
 *                 example: "expired"
 *     responses:
 *       200:
 *         description: Promo code status updated
 */
router.patch("/:id/status", authenticate,allowRoles("organizer","admin","user"), promoCodeController.updatePromoCodeStatus);

module.exports = router;
