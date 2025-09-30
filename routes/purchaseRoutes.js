const express = require("express");
const router = express.Router();
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");
const validate = require("../middlewares/validate");
const { promocodeSchema } = require("../validations/promocodeValidation");
const controller = require("../controllers/purchaseController");

/**
 * @swagger
 * /api/purchase/apply-promocode:
 *   post:
 *     tags: [Tickets]
 *     summary: Apply promocode to purchase ticket
 *     description: Validates and applies a promocode to ticket purchase, calculating discounts and updating usage counts
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ApplyPromocodeRequest'
 *           examples:
 *             basic:
 *               value:
 *                 eventId: "507f1f77bcf86cd799439011"
 *                 ticketTypeId: "507f1f77bcf86cd799439012"
 *                 promocode: "SUMMER20"
 *                 quantity: 2
 *     responses:
 *       200:
 *         description: Promocode applied successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApplyPromocodeResponse'
 *             examples:
 *               success:
 *                 value:
 *                   success: true
 *                   originalPrice: 100
 *                   discountApplied: 20
 *                   totalToPay: 80
 *                   promocode: "SUMMER20"
 *       400:
 *         description: Invalid input or promocode restrictions violated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalidPromo:
 *                 value:
 *                   message: "Invalid promocode"
 *                   code: "INVALID_PROMOCODE"
 *               usageLimit:
 *                 value:
 *                   message: "Promocode usage limit reached"
 *                   code: "USAGE_LIMIT_REACHED"
 *       401:
 *         description: Unauthorized - missing or invalid token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - organizer role required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post("/apply-promocode", authenticate, allowRoles("organizer"), validate(promocodeSchema), controller.applyPromocode);

module.exports = router;