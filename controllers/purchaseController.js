const Promocode = require("../models/Promocode");
const TicketType = require("../models/TicketType");
const Event = require("../models/Event");
const UsageLog = require("../models/PromocodeUsageLog");
const mongoose = require("mongoose");

//APPLY PROMOCODES
exports.applyPromocode = async (req, res) => {
  try {
      // Basic input validation
    const { eventId, ticketTypeId, promocode: code, quantity } = req.body;
    const userId = req.user._id;

    // Validate ObjectId formats
    if (!mongoose.Types.ObjectId.isValid(eventId) || 
        !mongoose.Types.ObjectId.isValid(ticketTypeId)) {
      return res.status(400).json({ message: "Invalid ID format" });
    }

    // Validate promocode exists and belongs to event
    const promo = await Promocode.findOne({ code, eventId });
    if (!promo) {
      return res.status(400).json({ message: "Promocode not found for this event" });
    }

    // Validate event exists and is active
    const event = await Event.findOne({ 
      _id: eventId,
      status: "active"  // Ensure event is active
    });
    if (!event) {
      return res.status(400).json({ message: "Event not found or inactive" });
    }

    // Validate ticket belongs to event and is active
    const ticket = await TicketType.findOne({ 
      _id: ticketTypeId, 
      eventId,
      status: "active"  // Ensure ticket is active
    });
    if (!ticket) {
      return res.status(400).json({ message: "Ticket not found or inactive for this event" });
    }

    // Validate promocode belongs to event's organizer
    if (!promo.organizerId.equals(event.organizerId)) {
      return res.status(400).json({ message: "Promocode doesn't belong to event organizer" });
    }

    // Check if promocode is restricted to specific ticket types
    if (promo.restrictions?.ticketTypes && 
        promo.restrictions.ticketTypes.length > 0 &&
        !promo.restrictions.ticketTypes.some(id => id.equals(ticketTypeId))) {
      return res.status(400).json({ message: "Promocode not valid for this ticket type" });
    }

    if (!eventId || !ticketTypeId || !code || !quantity) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (isNaN(quantity)) {  // Fixed: Added missing parenthesis
      return res.status(400).json({ message: "Quantity must be a number" });
    }

    if (promo.status !== "active") {
      return res.status(400).json({ message: "This promocode is not active" });
    }

    // Check expiration
    if (new Date() > new Date(promo.validity.validTo)) {  // Fixed: Added Date conversion
      return res.status(400).json({ message: "Promocode has expired" });
    }

    // Check usage limits
    if (promo.restrictions?.usageLimit && promo.usageCount >= promo.restrictions.usageLimit) {
      return res.status(400).json({ message: "Promocode usage limit reached" });
    }

    // Check user limits
    if (promo.restrictions?.userLimit) {
      const userUsage = await UsageLog.countDocuments({ userId, promocodeId: promo._id });
      if (userUsage >= promo.restrictions.userLimit) {
        return res.status(400).json({ message: "You've reached your usage limit for this promocode" });
      }
    }

    // Check ticket availability
    if (!ticket.availability.unlimitedQuantity && 
        ticket.availability.availableQuantity < quantity) {
      return res.status(400).json({ message: "Not enough tickets available" });
    }

    // Calculate discount
    let discount = 0;
    const basePrice = ticket.pricing.basePrice * quantity;

    if (promo.type === "percentage") {
      discount = (promo.value / 100) * basePrice;
      if (promo.restrictions?.maxDiscount) {
        discount = Math.min(discount, promo.restrictions.maxDiscount * quantity);  // Fixed: Multiply maxDiscount by quantity
      }
    } else if (promo.type === "fixed_amount") {
      discount = Math.min(promo.value * quantity, basePrice);
    }
      // In your applyPromocode function
      else if (promo.type === "free_shipping") {
      // Calculate shipping discount
      const shippingFee = ticket.pricing.fees.shipping || 0;
      discount = shippingFee * quantity;
      
      // Optional: Validate if shipping actually exists
      if (shippingFee <= 0) {
        return res.status(400).json({ 
          message: "This ticket has no shipping fees",
          code: "NO_SHIPPING_FEES"
        });
      }
      
      // Ensure discount doesn't exceed order total (safety)
      discount = Math.min(discount, basePrice);
    }

    const total = basePrice - discount;

    // Check minimum order value
    if (promo.restrictions?.minOrderValue && basePrice < promo.restrictions.minOrderValue) {  // Changed to basePrice for min order check
      return res.status(400).json({ 
        message: `Minimum order value of ${promo.restrictions.minOrderValue} not met`
      });
    }

    // Update promocode usage
    promo.usageCount += 1;
    if (promo.restrictions?.usageLimit && promo.usageCount >= promo.restrictions.usageLimit) {
      promo.status = "used_up";
    }
    await promo.save();

    // Update ticket availability
    await TicketType.updateOne(
      { _id: ticketTypeId },
      { 
        $inc: { 
          "availability.soldQuantity": quantity,
          "availability.availableQuantity": -quantity
        } 
      }
    );

    // Log the usage
    await UsageLog.create({
      userId,
      promocodeId: promo._id,
      eventId,
      ticketTypeId,
      usedAt: new Date()
    });

    // Simple response
    res.status(200).json({
      success: true,
      originalPrice: basePrice,
      discountApplied: discount,
      totalToPay: total,
      promocode: promo.code
    });

  } catch (err) {
    console.error("Promocode error:", err);
    res.status(500).json({ message: "Error applying promocode", error: err.message });
  }
};