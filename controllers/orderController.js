const Order = require("../models/Order");
const TicketType = require("../models/TicketType");
const Event = require("../models/Event");
const PromoCode = require("../models/promoCode.model");
const CustomForm = require("../models/CustomForm");
const { v4: uuidv4 } = require("uuid");
const mongoose = require("mongoose");
const Ticket = require("../models/Ticket");
// Fees & taxes calculation
const calculateFeesAndTaxes = (subtotal) => {
  const fees = +(subtotal * 0.10).toFixed(2);
  const taxes = +(subtotal * 0.09).toFixed(2);
  return { fees, taxes };
};
// Allocate tickets across tiers if needed
const allocateTicketsAcrossTiers = (ticketType, quantity) => {
  const tiers = ticketType.pricing.tierPricing.sort((a, b) => a.tier - b.tier);
  let remaining = quantity;
  const allocation = [];
  for (const tier of tiers) {
    const availableInTier = tier.quantity - tier.sold;
    if (availableInTier <= 0) continue;
    const allocateQty = Math.min(availableInTier, remaining);
    tier.sold += allocateQty;
    allocation.push({ tier, quantity: allocateQty });
    remaining -= allocateQty;
    if (remaining === 0) break;
  }
  if (remaining > 0) throw new Error(`Not enough tickets available for ${ticketType.name}`);
  return allocation;
};
// Validate customFields against customForms
const validateCustomFields = async (ticketType, attendees) => {
  if (!ticketType.customForms || !ticketType.customForms.length) return attendees;
  const forms = await CustomForm.find({ _id: { $in: ticketType.customForms }, status: "active" });
  return attendees.map((attendee) => {
    const validatedFields = {};
    forms.forEach((form) => {
      form.fields.forEach((field) => {
        if (field.required && !(attendee.customFields && attendee.customFields[field.fieldId] !== undefined)) {
          throw new Error(`Missing required field: ${field.label}`);
        }
        validatedFields[field.fieldId] = attendee.customFields ? attendee.customFields[field.fieldId] : null;
      });
    });
    return { ...attendee, customFields: validatedFields };
  });
};
// Create Order
exports.createOrder = async (req, res) => {
  try {
    const { eventId, items: bodyItems = [], promoCode: promoCodeId, billing } = req.body;
    if (!eventId) return res.status(400).json({ message: "eventId is required" });
    if (!bodyItems.length) return res.status(400).json({ message: "No items provided for order" });
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: "Event not found" });
    const ticketTypeIds = bodyItems.map(i => i.ticketTypeId);
    const ticketTypes = await TicketType.find({ _id: { $in: ticketTypeIds } });
    const ticketTypeMap = {};
    ticketTypes.forEach(tt => ticketTypeMap[tt._id.toString()] = tt);
    const orderItems = [];
    let subtotal = 0;
    for (const item of bodyItems) {
      const ticketType = ticketTypeMap[item.ticketTypeId];
      if (!ticketType) return res.status(404).json({ message: `Ticket type ${item.ticketTypeId} not found` });
      // Allocate tickets across tiers
      const allocations = allocateTicketsAcrossTiers(ticketType, item.quantity);
      // Validate custom fields for attendees
      const attendees = await validateCustomFields(ticketType, item.attendees || []);
      // Prepare order items
      allocations.forEach(({ tier, quantity }) => {
        const unitPrice = tier.price;
        const totalPrice = +(unitPrice * quantity).toFixed(2);
        subtotal += totalPrice;
        orderItems.push({
          ticketTypeId: ticketType._id,
          ticketTypeName: ticketType.name,
          quantity,
          unitPrice,
          totalPrice,
          attendees, 
        });
      });
      // Update ticket type availability
      ticketType.availability.soldQuantity += item.quantity;
      ticketType.availability.availableQuantity =
        ticketType.availability.totalQuantity - ticketType.availability.soldQuantity - ticketType.availability.reservedQuantity;
      if (ticketType.availability.availableQuantity <= 0) ticketType.status = "sold_out";
      await ticketType.save();
    }
    const { fees, taxes } = calculateFeesAndTaxes(subtotal);
    // Promo code logic
    let discount = 0;
    let promoCodeData = null;
    if (promoCodeId) {
      const promo = await PromoCode.findById(promoCodeId);
      if (promo) {
        const now = new Date();
        if (promo.status !== "active") throw new Error("Promo code not active");
        if (promo.validity.validFrom > now || promo.validity.validTo < now) throw new Error("Promo code expired");
        if (promo.restrictions.usageLimit && promo.restrictions.usageCount >= promo.restrictions.usageLimit)
          throw new Error("Promo code usage limit reached");
        // Check ticket type restrictions
        const restrictedTypes = promo.restrictions.ticketTypes.map(id => id.toString());
        const hasRestrictedTicket = bodyItems.some(i => restrictedTypes.includes(i.ticketTypeId));
        if (restrictedTypes.length && !hasRestrictedTicket) throw new Error("Promo code not valid for selected tickets");
        if (promo.type === "percentage") discount = +(subtotal * (promo.value / 100)).toFixed(2);
        else if (promo.type === "fixed_amount") discount = +promo.value.toFixed(2);
        if (discount > subtotal) discount = subtotal;
        promoCodeData = { _id: promo._id, code: promo.code, discountAmount: discount, type: promo.type };
        promo.usageCount = (promo.usageCount || 0) + 1;
        await promo.save();
      }
    }
    const total = +(subtotal + fees + taxes - discount).toFixed(2);
    const order = new Order({
      orderNumber: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: req.user._id,
      eventId: event._id,
      organizerId: event.organizerId,
      items: orderItems,
      pricing: { subtotal, fees, taxes, discount, total, currency: "USD" },
      billing,
      promoCode: promoCodeData?._id || null,
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    await order.save();
    res.status(201).json({ message: "Order created successfully", order });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({ message: error.message });
  }
};
// @desc    Process payment for an order and generate tickets
// @route   POST /api/orders/:orderId/pay
// @access  User
exports.processPayment = async (req, res) => {
  try {
    const { paymentMethod, transactionId, processor = "stripe" } = req.body;
    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to pay for this order" });
    }

    if (order.status !== "pending") {
      return res.status(400).json({ message: "Order cannot be paid in its current state" });
    }

    // Update payment details
    order.payment = {
      method: paymentMethod,
      processor: processor,
      transactionId: transactionId,
      status: "completed",
      paidAt: new Date(),
      refunds: []
    };

    order.status = "confirmed";
    order.updatedAt = new Date();

    await order.save();

    // NOW generate tickets after successful payment
    const ticketsToInsert = [];
    for (const item of order.items) {
      for (const att of item.attendees) {
        const ticketNumber = `TICKET-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        const qrCode = `QR-${ticketNumber}-${uuidv4().slice(0, 8).toUpperCase()}`;
        
        const ticketFee = +(item.unitPrice * 0.10).toFixed(2);
        const ticketTotalPrice = +(item.unitPrice + ticketFee).toFixed(2);

        // Fetch event details for ticket
        const event = await Event.findById(order.eventId);

        ticketsToInsert.push({
          eventId: order.eventId,
          ticketTypeId: item.ticketTypeId,
          userId: order.userId,
          orderId: order._id,
          ticketNumber,
          qrCode,
          barcode: Math.floor(100000000000 + Math.random() * 900000000000).toString(),
          pricing: {
            basePrice: item.unitPrice,
            fees: ticketFee,
            totalPrice: ticketTotalPrice,
            currency: "USD"
          },
          attendee: att,
          event: {
            title: event.title,
            date: event.dates.startDate,
            location: event.location.name || event.location.address?.city || ""
          },
          ticketType: {
            name: item.ticketTypeName
          },
          status: "active",
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    }

    const tickets = await Ticket.insertMany(ticketsToInsert);
    console.log("Tickets generated after payment:", tickets.length);

    // Update ticket type availability - convert reserved to sold
    for (const item of order.items) {
      const ticketType = await TicketType.findById(item.ticketTypeId);
      if (ticketType && !ticketType.availability.unlimitedQuantity) {
        // Move from reserved to sold
        ticketType.availability.reservedQuantity = Math.max(0, ticketType.availability.reservedQuantity - item.quantity);
        ticketType.availability.soldQuantity += item.quantity;
        ticketType.availability.availableQuantity = 
          ticketType.availability.totalQuantity - 
          ticketType.availability.soldQuantity - 
          ticketType.availability.reservedQuantity;
        
        await ticketType.save();
      }
    }

    // Update order with ticket references
    order.tickets = tickets.map(ticket => ticket._id);
    await order.save();

    // Populate order for response
    const populatedOrder = await Order.findById(order._id)
      .populate('tickets')
      .populate('promoCode');

    res.status(200).json({
      success: true,
      message: "Payment processed successfully and tickets generated",
      order: populatedOrder,
      tickets
    });
  } catch (error) {
    console.error("Error processing payment:", error);
    res.status(500).json({ message: "Error processing payment" });
  }
};
// @desc    Get all orders with filters
// @route   GET /api/orders
// @access  Admin/Organizer
exports.getAllOrders = async (req, res) => {
  try {
    const { eventId, status, startDate, endDate, userId, page = 1, limit = 10 } = req.query;

    const filter = {};

    if (eventId) filter.eventId = eventId;
    if (status) filter.status = status;
    if (userId) filter.userId = userId;

    // If user is organizer, only show their events' orders
    if (req.user.role === 'organizer') {
      const organizerEvents = await Event.find({ organizerId: req.user._id }).select('_id');
      filter.eventId = { $in: organizerEvents.map(e => e._id) };
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      populate: [
        { path: "userId", select: "name email" },
        { path: "eventId", select: "title" },
        { path: "tickets" }
      ],
      sort: { createdAt: -1 }
    };

    const orders = await Order.paginate(filter, options);

    res.status(200).json({
      success: true,
      count: orders.totalDocs,
      totalPages: orders.totalPages,
      currentPage: orders.page,
      orders: orders.docs,
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Get all pending refunds
// @route   GET /api/refunds
// @access  Admin/Organizer

exports.getAllPendingRefunds = async (req, res) => {
  try {
    const refunds = await Order.find({
      refundRequests: { $elemMatch: { status: "pending" } }
    }).populate("refundRequests"); // populate only user fields

    res.status(200).json({
      success: true,
      refunds
    });
  } catch (error) {
    console.error("Error fetching refunds:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// @desc    Get logged-in user's orders
// @route   GET /api/orders/my
// @access  User
exports.getMyOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      populate: [
        { path: "eventId", select: "title dates.startDate location.name" },
        { path: "tickets" }
      ],
      sort: { createdAt: -1 }
    };

    const orders = await Order.paginate({ userId: req.user._id }, options);

    res.status(200).json({
      success: true,
      count: orders.totalDocs,
      totalPages: orders.totalPages,
      currentPage: orders.page,
      orders: orders.docs,
    });
  } catch (error) {
    console.error("Error fetching user orders:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// @desc    Get order by ID
// @route   GET /api/orders/:orderId
// @access  User/Admin/Organizer
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId)
      .populate("userId", "name email")
      .populate("eventId", "title location dates")
      .populate("tickets")
      .populate("promoCode");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // User can only see their own orders unless admin/organizer
    if (
      order.userId._id.toString() !== req.user._id.toString() &&
      req.user.role !== "admin" &&
      req.user.role !== "organizer"
    ) {
      return res.status(403).json({ message: "Not authorized to view this order" });
    }

    // If organizer, verify they own the event
    if (req.user.role === "organizer") {
      const event = await Event.findById(order.eventId);
      if (event.organizerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized to view this order" });
      }
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    console.error("Error fetching order:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// @desc    Update order status (confirmed, cancelled, refunded)
// @route   PATCH /api/orders/:orderId/status
// @access  Admin/Organizer
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status, reason } = req.body;
    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // If organizer, verify they own the event
    if (req.user.role === "organizer") {
      const event = await Event.findById(order.eventId);
      if (event.organizerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized to update this order" });
      }
    }

    const oldStatus = order.status;
    order.status = status;
    order.updatedAt = new Date();

    // If cancelled/refunded, deactivate tickets and restore ticket type availability
    if ((status === "cancelled" || status === "refunded") && 
        (oldStatus === "confirmed" || oldStatus === "pending")) {
      
      // Only cancel tickets if they exist (for confirmed orders)
      if (order.tickets && order.tickets.length > 0) {
        await Ticket.updateMany(
          { _id: { $in: order.tickets } },
          { status: "cancelled" }
        );
      }

      // Restore ticket type availability
      for (const item of order.items) {
        const ticketType = await TicketType.findById(item.ticketTypeId);
        if (ticketType && !ticketType.availability.unlimitedQuantity) {
          if (oldStatus === "confirmed") {
            // Was confirmed - reduce sold quantity
            ticketType.availability.soldQuantity = Math.max(0, ticketType.availability.soldQuantity - item.quantity);
          } else if (oldStatus === "pending") {
            // Was pending - reduce reserved quantity
            ticketType.availability.reservedQuantity = Math.max(0, ticketType.availability.reservedQuantity - item.quantity);
          }
          
          ticketType.availability.availableQuantity = 
            ticketType.availability.totalQuantity - 
            ticketType.availability.soldQuantity - 
            ticketType.availability.reservedQuantity;
          
          if (ticketType.status === 'sold_out' && ticketType.availability.availableQuantity > 0) {
            ticketType.status = 'active';
          }
          
          await ticketType.save();
        }
      }

      // Add refund record if payment was completed
      if (order.payment.status === "completed") {
        order.payment.status = "refunded";
        order.payment.refunds.push({
          amount: order.pricing.total,
          reason: reason || "Admin initiated refund",
          refundedAt: new Date(),
          refundId: `RFND-${Date.now()}`,
        });
      }
    }

    await order.save();

    res.status(200).json({ 
      success: true, 
      message: `Order status updated to ${status}`,
      order 
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// @desc    Cancel user's own order
// @route   PATCH /api/orders/:orderId/cancel
// @access  User
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (order.status !== "confirmed" && order.status !== "pending") {
      return res.status(400).json({ message: "Order cannot be cancelled in its current state" });
    }

    // Check if event has already started
    const event = await Event.findById(order.eventId);
    if (event.dates.startDate < new Date()) {
      return res.status(400).json({ message: "Cannot cancel order after event has started" });
    }

    order.status = "cancelled";
    order.updatedAt = new Date();

    // Only cancel tickets if they exist (for confirmed orders)
    if (order.tickets && order.tickets.length > 0) {
      await Ticket.updateMany(
        { _id: { $in: order.tickets } },
        { status: "cancelled" }
      );
    }

    // Restore ticket type availability
    for (const item of order.items) {
      const ticketType = await TicketType.findById(item.ticketTypeId);
      if (ticketType && !ticketType.availability.unlimitedQuantity) {
        if (order.status === "confirmed") {
          // Was confirmed - reduce sold quantity
          ticketType.availability.soldQuantity = Math.max(0, ticketType.availability.soldQuantity - item.quantity);
        } else if (order.status === "pending") {
          // Was pending - reduce reserved quantity
          ticketType.availability.reservedQuantity = Math.max(0, ticketType.availability.reservedQuantity - item.quantity);
        }
        
        ticketType.availability.availableQuantity = 
          ticketType.availability.totalQuantity - 
          ticketType.availability.soldQuantity - 
          ticketType.availability.reservedQuantity;
        
        if (ticketType.status === 'sold_out' && ticketType.availability.availableQuantity > 0) {
          ticketType.status = 'active';
        }
        
        await ticketType.save();
      }
    }

    // Refund logic if already paid
    if (order.payment.status === "completed") {
      order.payment.status = "refunded";
      order.payment.refunds.push({
        amount: order.pricing.total,
        reason: "User cancelled",
        refundedAt: new Date(),
        refundId: `RFND-${Date.now()}`,
      });
    }

    await order.save();

    res.status(200).json({ 
      success: true, 
      message: "Order cancelled successfully",
      order 
    });
  } catch (error) {
    console.error("Error cancelling order:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// @desc    Apply promo code to calculate discount
// @route   POST /api/orders/apply-promo
// @access  User
exports.applyPromoCode = async (req, res) => {
  try {
    const { promoCode, eventId, subtotal } = req.body;

    if (!promoCode || !eventId || subtotal === undefined) {
      return res.status(400).json({ message: "promoCode, eventId, and subtotal are required" });
    }

    // Fetch promo details
    const promo = await PromoCode.findOne({ 
      code: promoCode,
      eventId: eventId,
      status: "active"
    });

    if (!promo) {
      return res.status(404).json({ message: "Invalid or inactive promo code" });
    }

    // Validate promo code restrictions
    const now = new Date();
    
    if (promo.validity.validFrom && now < promo.validity.validFrom) {
      return res.status(400).json({ message: "Promo code is not yet valid" });
    }

    if (promo.validity.validTo && now > promo.validity.validTo) {
      return res.status(400).json({ message: "Promo code has expired" });
    }

    if (promo.restrictions.usageLimit && promo.restrictions.usageCount >= promo.restrictions.usageLimit) {
      return res.status(400).json({ message: "Promo code has reached maximum uses" });
    }

    if (promo.restrictions.minOrderValue && subtotal < promo.restrictions.minOrderValue) {
      return res.status(400).json({ 
        message: `Minimum order value of ${promo.restrictions.minOrderValue} required` 
      });
    }

    // Calculate discount
    let discount = 0;
    if (promo.type === "percentage") {
      discount = +(subtotal * (promo.value / 100)).toFixed(2);
    } else if (promo.type === "fixed_amount") {
      discount = +promo.value.toFixed(2);
    }

    // Apply max discount limit
    if (promo.restrictions.maxDiscount && discount > promo.restrictions.maxDiscount) {
      discount = +promo.restrictions.maxDiscount.toFixed(2);
    }

    // Ensure discount doesn't exceed subtotal
    if (discount > subtotal) {
      discount = subtotal;
    }

    const total = +(subtotal - discount).toFixed(2);

    res.status(200).json({
      success: true,
      discount,
      discountedTotal: total,
      promoDetails: {
        code: promo.code,
        type: promo.type,
        value: promo.value,
        name: promo.name
      }
    });
  } catch (error) {
    console.error("Error applying promo code:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// @desc    Approve or reject a user's refund request
// @route   PATCH /api/orders/:orderId/refund-request/:requestId
// @access  Admin/Organizer
exports.respondToRefundRequest = async (req, res) => {
  try {
    const { action, responseMessage } = req.body; // action = "approve" or "reject"
    const order = await Order.findById(req.params.orderId);

    if (!order) return res.status(404).json({ message: "Order not found" });

    // If organizer, verify they own the event
    if (req.user.role === "organizer") {
      const event = await Event.findById(order.eventId);
      if (event.organizerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized" });
      }
    }

    const refundRequest = order.refundRequests.id(req.params.requestId);
    if (!refundRequest) return res.status(404).json({ message: "Refund request not found" });
    if (refundRequest.status !== "pending") {
      return res.status(400).json({ message: "Refund request already responded" });
    }

    if (action === "approve") {
      refundRequest.status = "approved";
      refundRequest.respondedAt = new Date();
      refundRequest.responseMessage = responseMessage || "Approved by admin";

      // Process refund like your existing refundOrder logic
      order.status = "refunded";
      order.payment.status = "refunded";
      order.payment.refunds.push({
        amount: order.pricing.total,
        reason: refundRequest.reason,
        refundedAt: new Date(),
        refundId: `RFND-${Date.now()}`,
      });

      // Cancel tickets
      await Ticket.updateMany(
        { _id: { $in: order.tickets } },
        { status: "refunded" }
      );

      // Restore ticket type availability
      for (const item of order.items) {
        const ticketType = await TicketType.findById(item.ticketTypeId);
        if (ticketType && !ticketType.availability.unlimitedQuantity) {
          ticketType.availability.soldQuantity = Math.max(0, ticketType.availability.soldQuantity - item.quantity);
          ticketType.availability.availableQuantity = 
            ticketType.availability.totalQuantity - 
            ticketType.availability.soldQuantity - 
            ticketType.availability.reservedQuantity;
          if (ticketType.status === 'sold_out' && ticketType.availability.availableQuantity > 0) {
            ticketType.status = 'active';
          }
          await ticketType.save();
        }
      }

    } else if (action === "reject") {
      refundRequest.status = "rejected";
      refundRequest.respondedAt = new Date();
      refundRequest.responseMessage = responseMessage || "Rejected by admin";
    } else {
      return res.status(400).json({ message: "Invalid action" });
    }

    await order.save();

    res.status(200).json({ success: true, message: `Refund request ${action}ed`, refundRequest });
  } catch (error) {
    console.error("Error responding to refund request:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// @desc    Get all refund requests
// @route   GET /api/refunds
// @access  Admin/Organizer
exports.getAllRefundRequests = async (req, res) => {
  try {
    const { status, eventId, userId, page = 1, limit = 10 } = req.query;

    const filter = {};

    // Only fetch orders with at least one refund request
    filter["payment.refunds.0"] = { $exists: true };

    if (status) filter.status = status;
    if (eventId) filter.eventId = eventId;
    if (userId) filter.userId = userId;

    // If user is organizer, only show refunds for their events
    if (req.user.role === "organizer") {
      const organizerEvents = await Event.find({ organizerId: req.user._id }).select("_id");
      filter.eventId = { $in: organizerEvents.map(e => e._id) };
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      populate: [
        { path: "userId", select: "name email" },
        { path: "eventId", select: "title" }
      ],
      sort: { "payment.refunds.refundedAt": -1 }
    };

    const refunds = await Order.paginate(filter, options);

    // Transform the data to return individual refund entries
    const refundRequests = refunds.docs.map(order => {
      return order.payment.refunds.map(refund => ({
        refundId: refund.refundId,
        orderId: order._id,
        orderNumber: order.orderNumber,
        user: order.userId,
        event: order.eventId,
        amount: refund.amount,
        reason: refund.reason,
        refundedAt: refund.refundedAt,
        orderStatus: order.status
      }));
    }).flat();

    res.status(200).json({
      success: true,
      count: refundRequests.length,
      totalPages: refunds.totalPages,
      currentPage: refunds.page,
      refunds: refundRequests
    });
  } catch (error) {
    console.error("Error fetching refund requests:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
// @desc    Refund an order
// @route   POST /api/orders/:orderId/refund
// @access  Admin/Organizer
exports.refundOrder = async (req, res) => {
  try {
    const { amount, reason } = req.body;
    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // If organizer, verify they own the event
    if (req.user.role === "organizer") {
      const event = await Event.findById(order.eventId);
      if (event.organizerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized to refund this order" });
      }
    }

    if (order.payment.status !== "completed") {
      return res.status(400).json({ message: "Order payment not completed, cannot refund" });
    }

    const refundAmount = amount || order.pricing.total;

    // Add refund record
    order.payment.refunds.push({
      amount: refundAmount,
      reason: reason || "Admin initiated refund",
      refundedAt: new Date(),
      refundId: `RFND-${Date.now()}`,
    });

    order.payment.status = "refunded";
    order.status = "refunded";
    order.updatedAt = new Date();

    // Cancel tickets
    await Ticket.updateMany(
      { _id: { $in: order.tickets } },
      { status: "refunded" }
    );

    // Restore ticket type availability
    for (const item of order.items) {
      const ticketType = await TicketType.findById(item.ticketTypeId);
      if (ticketType && !ticketType.availability.unlimitedQuantity) {
        ticketType.availability.soldQuantity = Math.max(0, ticketType.availability.soldQuantity - item.quantity);
        ticketType.availability.availableQuantity = 
          ticketType.availability.totalQuantity - 
          ticketType.availability.soldQuantity - 
          ticketType.availability.reservedQuantity;
        
        if (ticketType.status === 'sold_out' && ticketType.availability.availableQuantity > 0) {
          ticketType.status = 'active';
        }
        
        await ticketType.save();
      }
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: `Order refunded successfully for amount: ${refundAmount}`,
      order
    });
  } catch (error) {
    console.error("Error processing refund:", error);
    res.status(500).json({ message: "Error processing refund" });
  }
};
// @desc    Request a refund
// @route   POST /api/orders/:orderId/refund-request
// @access  User
exports.requestRefund = async (req, res) => {
  try {
    const { reason } = req.body;
    const order = await Order.findById(req.params.orderId);

    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Cannot request refund for cancelled or refunded orders
    if (["cancelled", "refunded"].includes(order.status)) {
      return res.status(400).json({ message: "Refund cannot be requested for this order" });
    }

    // Add refund request
    order.refundRequests.push({
      userId: req.user._id,
      reason
    });

    await order.save();

    res.status(200).json({
      success: true,
      message: "Refund request submitted successfully",
      refundRequest: order.refundRequests[order.refundRequests.length - 1]
    });
  } catch (error) {
    console.error("Error requesting refund:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Reissue tickets for an order
// @route   POST /api/orders/:orderId/reissue-tickets
// @access  Admin/Organizer
exports.reissueTickets = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // If organizer, verify they own the event
    if (req.user.role === "organizer") {
      const event = await Event.findById(order.eventId);
      if (event.organizerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized to reissue tickets for this order" });
      }
    }

    // Only reissue tickets for confirmed orders
    if (order.status !== "confirmed") {
      return res.status(400).json({ message: "Can only reissue tickets for confirmed orders" });
    }

    // Delete old tickets
    await Ticket.deleteMany({ orderId: order._id });

    // Generate new tickets
    const ticketsToInsert = [];
    for (const item of order.items) {
      for (const att of item.attendees) {
        const ticketNumber = `TICKET-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        const qrCode = `QR-${ticketNumber}-${uuidv4().slice(0, 8).toUpperCase()}`;
        
        const ticketFee = +(item.unitPrice * 0.10).toFixed(2);
        const ticketTotalPrice = +(item.unitPrice + ticketFee).toFixed(2);

        // Fetch event details
        const event = await Event.findById(order.eventId);

        ticketsToInsert.push({
          eventId: order.eventId,
          ticketTypeId: item.ticketTypeId,
          userId: order.userId,
          orderId: order._id,
          ticketNumber,
          qrCode,
          barcode: Math.floor(100000000000 + Math.random() * 900000000000).toString(),
          pricing: {
            basePrice: item.unitPrice,
            fees: ticketFee,
            totalPrice: ticketTotalPrice,
            currency: "USD"
          },
          attendee: att,
          event: {
            title: event.title,
            date: event.dates.startDate,
            location: event.location.name || event.location.address?.city || ""
          },
          ticketType: {
            name: item.ticketTypeName
          },
          status: "active",
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    }

    const newTickets = await Ticket.insertMany(ticketsToInsert);

    // Update order with new ticket references
    order.tickets = newTickets.map(ticket => ticket._id);
    order.updatedAt = new Date();
    await order.save();

    res.status(200).json({
      success: true,
      message: "Tickets reissued successfully",
      tickets: newTickets
    });
  } catch (error) {
    console.error("Error reissuing tickets:", error);
    res.status(500).json({ message: "Error reissuing tickets" });
  }
};
// @desc    Delete an order (Admin only)
// @route   DELETE /api/orders/:orderId
// @access  Admin
exports.deleteOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Delete tickets first (if they exist)
    if (order.tickets && order.tickets.length > 0) {
      await Ticket.deleteMany({ orderId: order._id });
    }

    // Restore ticket type availability before deleting order
    for (const item of order.items) {
      const ticketType = await TicketType.findById(item.ticketTypeId);
      if (ticketType && !ticketType.availability.unlimitedQuantity) {
        if (order.status === "confirmed") {
          ticketType.availability.soldQuantity = Math.max(0, ticketType.availability.soldQuantity - item.quantity);
        } else if (order.status === "pending") {
          ticketType.availability.reservedQuantity = Math.max(0, ticketType.availability.reservedQuantity - item.quantity);
        }
        
        ticketType.availability.availableQuantity = 
          ticketType.availability.totalQuantity - 
          ticketType.availability.soldQuantity - 
          ticketType.availability.reservedQuantity;
        
        await ticketType.save();
      }
    }

    // Delete order
    await Order.findByIdAndDelete(req.params.orderId);

    res.status(200).json({
      success: true,
      message: "Order and associated tickets deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting order:", error);
    res.status(500).json({ message: "Error deleting order" });
  }
};