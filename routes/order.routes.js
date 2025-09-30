const express = require("express");
const router = express.Router();
const orderController = require("../controllers/orderController");
const authenticate = require("../middlewares/authenticate");
const allowRoles = require("../middlewares/allowRoles");

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management endpoints
 */

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Create a new order
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [eventId, items, billing]
 *             properties:
 *               eventId:
 *                 type: string
 *                 example: "65123abc456def7890123456"
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [ticketTypeId, quantity]
 *                   properties:
 *                     ticketTypeId:
 *                       type: string
 *                       example: "65123abc456def7890999999"
 *                     ticketTypeName:
 *                       type: string
 *                       example: "General Admission"
 *                     quantity:
 *                       type: number
 *                       example: 2
 *                     unitPrice:
 *                       type: number
 *                       example: 75
 *                     attendees:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           firstName:
 *                             type: string
 *                             example: "John"
 *                           lastName:
 *                             type: string
 *                             example: "Doe"
 *                           email:
 *                             type: string
 *                             example: "john@example.com"
 *                           customFields:
 *                             type: object
 *               billing:
 *                 type: object
 *                 required: [firstName, lastName, email]
 *                 properties:
 *                   firstName: 
 *                     type: string
 *                     example: "John"
 *                   lastName: 
 *                     type: string
 *                     example: "Doe"
 *                   email: 
 *                     type: string
 *                     example: "john@example.com"
 *                   address:
 *                     type: object
 *                     properties:
 *                       street: 
 *                         type: string
 *                         example: "123 Main St"
 *                       city: 
 *                         type: string
 *                         example: "New York"
 *                       state: 
 *                         type: string
 *                         example: "NY"
 *                       zipCode: 
 *                         type: string
 *                         example: "10001"
 *                       country: 
 *                         type: string
 *                         example: "USA"
 *               promoCode:
 *                 type: string
 *                 description: (Optional) PromoCode ObjectId
 *                 example: "65123abc456def7890111111"
 *     responses:
 *       201:
 *         description: Order created successfully
 *       400:
 *         description: Invalid input or bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Event or ticket type not found
 */
router.post("/", authenticate, orderController.createOrder);

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get all orders (Admin/Organizer only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: eventId
 *         schema:
 *           type: string
 *         description: Filter by event ID
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, confirmed, cancelled, refunded]
 *         description: Filter by order status
 *       - in: query
 *         name: userId
 *         schema:
 *           type: string
 *         description: Filter by user ID
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter orders from start date
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter orders to end date
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of orders per page
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - insufficient permissions
 */
router.get("/", authenticate, allowRoles("admin", "organizer"), orderController.getAllOrders);
router.get("/refunds",authenticate,orderController.getAllPendingRefunds);

/**
 * @swagger
 * /api/orders/my:
 *   get:
 *     summary: Get logged-in user's orders
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Number of orders per page
 *     responses:
 *       200:
 *         description: User orders retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/my", authenticate, orderController.getMyOrders);

/**
 * @swagger
 * /api/orders/apply-promo:
 *   post:
 *     summary: Apply promo code to calculate discount
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [promoCode, eventId, subtotal]
 *             properties:
 *               promoCode:
 *                 type: string
 *                 example: "SUMMER2024"
 *               eventId:
 *                 type: string
 *                 example: "65123abc456def7890123456"
 *               subtotal:
 *                 type: number
 *                 example: 150.00
 *     responses:
 *       200:
 *         description: Promo code applied successfully
 *       400:
 *         description: Invalid promo code or conditions not met
 *       401:
 *         description: Unauthorized
 */
router.post("/apply-promo", authenticate, orderController.applyPromoCode);
router.get("/refund-request",authenticate,orderController.getAllRefundRequests);
router.post("/:orderId/refund-request",authenticate,orderController.requestRefund);
router.patch("/:orderId/refund-request/:requestId",authenticate,orderController.respondToRefundRequest);
// router.post("/refund-request",authenticate,orderController.requestRefund)
/**
 * @swagger
 * /api/orders/{orderId}:
 *   get:
 *     summary: Get order by ID
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Order retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - not authorized to view this order
 *       404:
 *         description: Order not found
 */
router.get("/:orderId", authenticate, orderController.getOrderById);

/**
 * @swagger
 * /api/orders/{orderId}/pay:
 *   post:
 *     summary: Process payment for an order
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [paymentMethod, transactionId]
 *             properties:
 *               paymentMethod:
 *                 type: string
 *                 example: "credit_card"
 *               transactionId:
 *                 type: string
 *                 example: "txn_1ABCdef234ghi567"
 *               processor:
 *                 type: string
 *                 example: "stripe"
 *                 default: "stripe"
 *     responses:
 *       200:
 *         description: Payment processed successfully
 *       400:
 *         description: Order cannot be paid in current state
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - not authorized to pay for this order
 *       404:
 *         description: Order not found
 */
router.post("/:orderId/pay", authenticate, orderController.processPayment);

/**
 * @swagger
 * /api/orders/{orderId}/status:
 *   patch:
 *     summary: Update order status (Admin/Organizer only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [confirmed, cancelled, refunded]
 *                 example: "cancelled"
 *               reason:
 *                 type: string
 *                 example: "Customer requested cancellation"
 *     responses:
 *       200:
 *         description: Order status updated successfully
 *       400:
 *         description: Invalid status or bad request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - insufficient permissions
 *       404:
 *         description: Order not found
 */
router.patch("/:orderId/status", authenticate, allowRoles("admin", "organizer"), orderController.updateOrderStatus);

/**
 * @swagger
 * /api/orders/{orderId}/cancel:
 *   patch:
 *     summary: Cancel user's own order
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Order cancelled successfully
 *       400:
 *         description: Order cannot be cancelled
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - not authorized to cancel this order
 *       404:
 *         description: Order not found
 */
router.patch("/:orderId/cancel", authenticate, orderController.cancelOrder);

/**
 * @swagger
 * /api/orders/{orderId}/refund:
 *   post:
 *     summary: Refund an order (Admin/Organizer only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount:
 *                 type: number
 *                 description: Refund amount (defaults to full amount if not provided)
 *                 example: 81.75
 *               reason:
 *                 type: string
 *                 example: "Customer dissatisfaction"
 *     responses:
 *       200:
 *         description: Order refunded successfully
 *       400:
 *         description: Order cannot be refunded
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - insufficient permissions
 *       404:
 *         description: Order not found
 */
router.post("/:orderId/refund", authenticate, allowRoles("admin", "organizer"), orderController.refundOrder);
/**
 * @swagger
 * /api/orders/{orderId}/reissue-tickets:
 *   post:
 *     summary: Reissue tickets for an order (Admin/Organizer only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Tickets reissued successfully
 *       400:
 *         description: Cannot reissue tickets for this order
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - insufficient permissions
 *       404:
 *         description: Order not found
 */
router.post("/:orderId/reissue-tickets", authenticate, allowRoles("admin", "organizer"), orderController.reissueTickets);

/**
 * @swagger
 * /api/orders/{orderId}:
 *   delete:
 *     summary: Delete an order (Admin only)
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Order deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - admin access required
 *       404:
 *         description: Order not found
 */
router.delete("/:orderId", authenticate, allowRoles("admin","organizer"), orderController.deleteOrder);

module.exports = router;