const Event = require("../models/Event");
const Organizer = require("../models/Organizer");

// Manually mark event as awaiting
exports.markEventAsAwaiting = async (req, res) => {
  try {
    const { eventId } = req.params;
    const organizer = await Organizer.findOne({ userId: req.user._id });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const event = await Event.findOne({ _id: eventId, organizerId: organizer._id });
    if (!event) return res.status(404).json({ message: "Event not found" });

    if (!event.dates?.startDate || !event.dates?.endDate) {
      return res.status(400).json({ message: "Missing event start or end date" });
    }

    event.status = "awaiting";
    event.updatedAt = new Date();
    await event.save();

    res.status(200).json({ message: "Event marked as awaiting", event });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// Automatically update event status based on current time
exports.autoUpdateEventStatus = async (req, res) => {
  try {
    const now = new Date();

    // awaiting -> active
    await Event.updateMany(
      { status: "awaiting", "dates.startDate": { $lte: now }, "dates.endDate": { $gte: now } },
      { $set: { status: "active", updatedAt: now } }
    );

    // active -> inactive
    await Event.updateMany(
      { status: "active", "dates.endDate": { $lt: now } },
      { $set: { status: "inactive", updatedAt: now } }
    );

    res.status(200).json({ message: "Status updated based on event dates" });
  } catch (err) {
    res.status(500).json({ message: "Internal error", error: err.message });
  }
};
