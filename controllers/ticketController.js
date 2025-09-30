// ✅ FILE: controllers/ticketController.js

const Ticket = require("../models/Ticket");
const Event = require("../models/Event");
const User = require("../models/User");
const Organizer = require("../models/Organizer");
const mongoose = require("mongoose");

// GET User's Tickets
exports.getUserTickets = async (req, res) => {
  try {
    const userId = req.user._id;
    const { status, page = 1, limit = 10 } = req.query;

    const filter = { userId };
    if (status) filter.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const tickets = await Ticket.find(filter)
      .populate("eventId", "title slug images dates location")
      .populate("ticketTypeId", "name category")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Ticket.countDocuments(filter);

    return res.status(200).json({
      success: true,
      count: tickets.length,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      tickets
    });
  } catch (err) {
    console.error("Get User Tickets Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// ✅ GET Ticket by ID
exports.getTicketById = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(ticketId)) {
      return res.status(400).json({ message: "Invalid ticket ID" });
    }

    const ticket = await Ticket.findOne({ _id: ticketId, userId })
      .populate("eventId", "title slug images dates location organizer")
      .populate("ticketTypeId", "name description category benefits")
      .lean();

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    return res.status(200).json({
      success: true,
      ticket
    });
  } catch (err) {
    console.error("Get Ticket Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// ✅ TRANSFER Ticket
exports.transferTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const userId = req.user._id;
    const { toEmail, reason } = req.body;

    if (!toEmail) {
      return res.status(400).json({ message: "Recipient email is required" });
    }

    const ticket = await Ticket.findOne({ _id: ticketId, userId });
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (!ticket.transfer.transferable) {
      return res.status(400).json({ message: "This ticket is not transferable" });
    }

    if (ticket.status !== "active") {
      return res.status(400).json({ message: "Only active tickets can be transferred" });
    }

    const recipient = await User.findOne({ email: toEmail });
    if (!recipient) {
      return res.status(404).json({ message: "Recipient not found" });
    }

    // Add to transfer history
    ticket.transfer.transferHistory.push({
      fromUserId: userId,
      toUserId: recipient._id,
      transferredAt: new Date(),
      reason: reason || "Transfer"
    });

    // Update ticket ownership
    ticket.userId = recipient._id;
    ticket.updatedAt = new Date();

    await ticket.save();

    return res.status(200).json({
      success: true,
      message: "Ticket transferred successfully",
      ticket
    });
  } catch (err) {
    console.error("Transfer Ticket Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// ✅ CANCEL Ticket
exports.cancelTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const userId = req.user._id;

    const ticket = await Ticket.findOne({ _id: ticketId, userId });
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (ticket.status !== "active") {
      return res.status(400).json({ message: "Only active tickets can be cancelled" });
    }

    // Check if event has already started
    const event = await Event.findById(ticket.eventId);
    if (event.dates.startDate <= new Date()) {
      return res.status(400).json({ message: "Cannot cancel ticket after event has started" });
    }

    ticket.status = "cancelled";
    ticket.updatedAt = new Date();

    await ticket.save();

    return res.status(200).json({
      success: true,
      message: "Ticket cancelled successfully",
      ticket
    });
  } catch (err) {
    console.error("Cancel Ticket Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// ✅ ORGANIZER: Check-in Ticket
exports.checkInTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const userId = req.user._id;

    // Verify organizer
    const organizer = await Organizer.findOne({ userId });
    if (!organizer) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const ticket = await Ticket.findById(ticketId)
      .populate("eventId", "organizerId title");
    
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    // Verify organizer owns the event
    if (ticket.eventId.organizerId.toString() !== organizer._id.toString()) {
      return res.status(403).json({ message: "Not authorized to check-in tickets for this event" });
    }

    if (ticket.checkin.checkedIn) {
      return res.status(400).json({ message: "Ticket already checked in" });
    }

    ticket.checkin = {
      checkedIn: true,
      checkedInAt: new Date(),
      checkedInBy: userId,
      checkInLocation: req.body.location || "Main Entrance"
    };

    ticket.updatedAt = new Date();
    await ticket.save();

    return res.status(200).json({
      success: true,
      message: "Ticket checked in successfully",
      ticket
    });
  } catch (err) {
    console.error("Check-in Ticket Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// ✅ ORGANIZER: Get Event Tickets for Check-in
exports.getEventTicketsForCheckin = async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = req.user._id;

    const organizer = await Organizer.findOne({ userId });
    if (!organizer) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    // Verify event belongs to organizer
    const event = await Event.findOne({ _id: eventId, organizerId: organizer._id });
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const tickets = await Ticket.find({ eventId })
      .populate("userId", "profile.firstName profile.lastName email")
      .populate("ticketTypeId", "name category")
      .select("ticketNumber attendee checkin status createdAt")
      .sort({ createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: tickets.length,
      event: {
        title: event.title,
        startDate: event.dates.startDate
      },
      tickets
    });
  } catch (err) {
    console.error("Get Event Tickets Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};