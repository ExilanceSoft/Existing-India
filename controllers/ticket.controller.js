const Ticket = require("../models/ticket.model");
const Order = require("../models/order.model");
const { v4: uuidv4 } = require("uuid");

// View all tickets of logged-in user
exports.getMyTickets = async (req, res) => {
  try {
    const tickets = await Ticket.find({ userId: req.user._id });
    res.json(tickets);
  } catch (error) {
    console.error("Error fetching tickets:", error);
    res.status(500).json({ message: "Error fetching tickets", error: error.message });
  }
};

// Get ticket by ID
exports.getTicketById = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    res.json(ticket);
  } catch (error) {
    console.error("Error fetching ticket:", error);
    res.status(500).json({ message: "Error fetching ticket", error: error.message });
  }
};

// Check-in ticket
exports.checkInTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    if (ticket.checkin.checkedIn)
      return res.status(400).json({ message: "Ticket already checked in" });

    ticket.checkin.checkedIn = true;
    ticket.checkin.checkedInAt = new Date();
    ticket.checkin.checkedInBy = req.user._id;
    ticket.checkin.checkInLocation = req.body.location || "Main Gate";

    await ticket.save();

    res.json({ message: "Ticket checked in successfully", ticket });
  } catch (error) {
    console.error("Error checking in ticket:", error);
    res.status(500).json({ message: "Error checking in ticket", error: error.message });
  }
};

// Transfer ticket to another user
exports.transferTicket = async (req, res) => {
  try {
    const { toUserId, reason } = req.body;
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    if (!ticket.transfer.transferable)
      return res.status(400).json({ message: "Ticket is not transferable" });

    ticket.transfer.transferHistory.push({
      fromUserId: ticket.userId,
      toUserId,
      reason: reason || "Transferred"
    });

    ticket.userId = toUserId;
    await ticket.save();

    res.json({ message: "Ticket transferred successfully", ticket });
  } catch (error) {
    console.error("Error transferring ticket:", error);
    res.status(500).json({ message: "Error transferring ticket", error: error.message });
  }
};
