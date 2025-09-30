// controllers/seatController.js
const Seat = require("../models/Seat");
const SeatSection = require("../models/SeatSection");
const Order = require("../models/Order");
const Event = require("../models/Event");

// @desc    Get seating layout for an event
// @route   GET /api/seats/events/:eventId/seats
// @access  Public
exports.getEventSeatingLayout = async (req, res) => {
  try {
    const { eventId } = req.params;
    
    const sections = await SeatSection.find({ eventId });
    const seats = await Seat.find({ eventId })
      .populate('sectionId','name category displayProps')
      .select('row number seatLabel status type pricing sectionId characteristics');
    
    res.status(200).json({
      success: true,
      sections,
      seats
    });
  } catch (error) {
    console.error("Error fetching seating layout:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Reserve seats temporarily
// @route   POST /api/seats/reserve
// @access  User
exports.reserveSeats = async (req, res) => {
  try {
    const { eventId, seatIds } = req.body;
    const reservationTimeout = 15 * 60 * 1000; // 15 minutes reservation
    
    // Check if seats are available
    const seats = await Seat.find({ 
      _id: { $in: seatIds },
      eventId 
    });
    
    const unavailableSeats = seats.filter(seat => 
      seat.status !== 'available' && 
      (seat.status !== 'reserved' || new Date(seat.reservedUntil) > new Date())
    );
    
    if (unavailableSeats.length > 0) {
      return res.status(400).json({ 
        message: "Some seats are no longer available", 
        unavailableSeats: unavailableSeats.map(s => s.seatLabel) 
      });
    }
    
    // Reserve seats
    await Seat.updateMany(
      { _id: { $in: seatIds } },
      { 
        status: 'reserved',
        reservedUntil: new Date(Date.now() + reservationTimeout),
        reservedBy: req.user._id
      }
    );
    
    res.status(200).json({
      success: true,
      message: "Seats reserved temporarily",
      reservationExpires: new Date(Date.now() + reservationTimeout),
      seatIds
    });
  } catch (error) {
    console.error("Error reserving seats:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Release reserved seats
// @route   POST /api/seats/release
// @access  User
exports.releaseSeats = async (req, res) => {
  try {
    const { seatIds } = req.body;
    
    await Seat.updateMany(
      { _id: { $in: seatIds } },
      { 
        status: 'available',
        reservedUntil: null,
        reservedBy: null
      }
    );
    
    res.status(200).json({
      success: true,
      message: "Seats released successfully"
    });
  } catch (error) {
    console.error("Error releasing seats:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Create seat section
// @route   POST /api/seats/sections
// @access  Admin/Organizer
exports.createSeatSection = async (req, res) => {
  try {
    const { eventId, name, description, rows, seatsPerRow, category, displayProps } = req.body;
    
    // Verify event exists and user owns it (if organizer)
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    
    if (req.user.role === 'organizer' && event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to modify this event" });
    }
    
    const section = new SeatSection({
      eventId,
      name,
      description,
      rows,
      seatsPerRow,
      category,
      displayProps
    });
    
    await section.save();
    
    res.status(201).json({
      success: true,
      message: "Seat section created successfully",
      section
    });
  } catch (error) {
    console.error("Error creating seat section:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Update seat section
// @route   PUT /api/seats/sections/:sectionId
// @access  Admin/Organizer
exports.updateSeatSection = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const updateData = req.body;
    
    const section = await SeatSection.findById(sectionId);
    if (!section) {
      return res.status(404).json({ message: "Seat section not found" });
    }
    
    // Verify event ownership
    const event = await Event.findById(section.eventId);
    if (req.user.role === 'organizer' && event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to modify this section" });
    }
    
    const updatedSection = await SeatSection.findByIdAndUpdate(
      sectionId,
      updateData,
      { new: true, runValidators: true }
    );
    
    res.status(200).json({
      success: true,
      message: "Seat section updated successfully",
      section: updatedSection
    });
  } catch (error) {
    console.error("Error updating seat section:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Delete seat section
// @route   DELETE /api/seats/sections/:sectionId
// @access  Admin/Organizer
exports.deleteSeatSection = async (req, res) => {
  try {
    const { sectionId } = req.params;
    
    const section = await SeatSection.findById(sectionId);
    if (!section) {
      return res.status(404).json({ message: "Seat section not found" });
    }
    
    // Verify event ownership
    const event = await Event.findById(section.eventId);
    if (req.user.role === 'organizer' && event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this section" });
    }
    
    // Check if section has seats
    const seatCount = await Seat.countDocuments({ sectionId });
    if (seatCount > 0) {
      return res.status(400).json({ 
        message: "Cannot delete section with existing seats. Delete seats first." 
      });
    }
    
    await SeatSection.findByIdAndDelete(sectionId);
    
    res.status(200).json({
      success: true,
      message: "Seat section deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting seat section:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Bulk create seats for a section
// @route   POST /api/seats/bulk-create
// @access  Admin/Organizer
exports.bulkCreateSeats = async (req, res) => {
  try {
    const { eventId, sectionId, seatData } = req.body;
    
    // Verify event and section exist
    const event = await Event.findById(eventId);
    const section = await SeatSection.findById(sectionId);
    
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    if (!section) {
      return res.status(404).json({ message: "Seat section not found" });
    }
    
    // Verify event ownership
    if (req.user.role === 'organizer' && event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to modify this event" });
    }
    
    // Create seats
    const seatsToCreate = seatData.map(seat => ({
      eventId,
      sectionId,
      row: seat.row,
      number: seat.number,
      seatLabel: `${seat.row}${seat.number}`,
      type: seat.type || 'standard',
      status: seat.status || 'available',
      pricing: seat.pricing,
      characteristics: seat.characteristics || {}
    }));
    
    const createdSeats = await Seat.insertMany(seatsToCreate);
    
    res.status(201).json({
      success: true,
      message: `${createdSeats.length} seats created successfully`,
      seats: createdSeats
    });
  } catch (error) {
    console.error("Error bulk creating seats:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Update seat status (block/unblock maintenance)
// @route   PUT /api/seats/:seatId/status
// @access  Admin/Organizer
exports.updateSeatStatus = async (req, res) => {
  try {
    const { seatId } = req.params;
    const { status, reason } = req.body;
    
    const seat = await Seat.findById(seatId).populate('sectionId');
    if (!seat) {
      return res.status(404).json({ message: "Seat not found" });
    }
    
    // Verify event ownership
    const event = await Event.findById(seat.eventId);
    if (req.user.role === 'organizer' && event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to modify this seat" });
    }
    
    // Validate status transition
    if (seat.status === 'sold' && status !== 'sold') {
      return res.status(400).json({ 
        message: "Cannot change status of sold seat" 
      });
    }
    
    seat.status = status;
    if (reason) {
      seat.statusReason = reason;
    }
    
    await seat.save();
    
    res.status(200).json({
      success: true,
      message: `Seat status updated to ${status}`,
      seat
    });
  } catch (error) {
    console.error("Error updating seat status:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// @desc    Get seating analytics for an event
// @route   GET /api/seats/events/:eventId/analytics
// @access  Admin/Organizer
exports.getSeatingAnalytics = async (req, res) => {
  try {
    const { eventId } = req.params;
    
    // Verify event ownership
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    if (req.user.role === 'organizer' && event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to view analytics for this event" });
    }
    
    // Get seat statistics
    const totalSeats = await Seat.countDocuments({ eventId });
    const availableSeats = await Seat.countDocuments({ eventId, status: 'available' });
    const reservedSeats = await Seat.countDocuments({ eventId, status: 'reserved' });
    const soldSeats = await Seat.countDocuments({ eventId, status: 'sold' });
    const blockedSeats = await Seat.countDocuments({ eventId, status: 'blocked' });
    
    // Get section-wise breakdown
    const sectionBreakdown = await Seat.aggregate([
      { $match: { eventId: event._id } },
      {
        $lookup: {
          from: 'seatsections',
          localField: 'sectionId',
          foreignField: '_id',
          as: 'section'
        }
      },
      { $unwind: '$section' },
      {
        $group: {
          _id: '$section.name',
          total: { $sum: 1 },
          available: { $sum: { $cond: [{ $eq: ['$status', 'available'] }, 1, 0] } },
          reserved: { $sum: { $cond: [{ $eq: ['$status', 'reserved'] }, 1, 0] } },
          sold: { $sum: { $cond: [{ $eq: ['$status', 'sold'] }, 1, 0] } },
          blocked: { $sum: { $cond: [{ $eq: ['$status', 'blocked'] }, 1, 0] } }
        }
      }
    ]);
    
    // Revenue calculation
    const revenueData = await Seat.aggregate([
      { $match: { eventId: event._id, status: 'sold' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$pricing.totalPrice' },
          averagePrice: { $avg: '$pricing.totalPrice' }
        }
      }
    ]);
    
    res.status(200).json({
      success: true,
      analytics: {
        summary: {
          totalSeats,
          availableSeats,
          reservedSeats,
          soldSeats,
          blockedSeats,
          occupancyRate: totalSeats > 0 ? ((soldSeats / totalSeats) * 100).toFixed(2) : 0
        },
        sectionBreakdown,
        revenue: revenueData[0] || { totalRevenue: 0, averagePrice: 0 }
      }
    });
  } catch (error) {
    console.error("Error fetching seating analytics:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};