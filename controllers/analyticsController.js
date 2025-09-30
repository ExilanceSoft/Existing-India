//  controllers/analyticsController.js
const Analytics = require("../models/Analytics");
const Organizer = require("../models/Organizer");
// Create analytics data
exports.createAnalytics = async (req, res) => {
  try {
    const userId = req.user._id;
    const organizer = await Organizer.findOne({ userId });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const { eventId, type, date, metrics, demographics } = req.body;
    if (!eventId || !type || !date || !metrics) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const analytics = new Analytics({
      eventId,
      organizerId: organizer._id,
      type,
      date,
      metrics: typeof metrics === "string" ? JSON.parse(metrics) : metrics,
      demographics: demographics ? JSON.parse(demographics) : undefined,
      createdAt: new Date()
    });

    await analytics.save();
    res.status(201).json({ message: "Analytics created successfully", analytics });
  } catch (err) {
    res.status(500).json({ message: "Internal server error", error: err.message });
  }
};

exports.updateAnalytics = async (req, res) => {
  try {
    const { analyticsId } = req.params;
    const userId = req.user._id;

    const organizer = await Organizer.findOne({ userId });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const analytics = await Analytics.findOne({ _id: analyticsId, organizerId: organizer._id });
    if (!analytics) return res.status(404).json({ message: "Analytics not found" });

    const updatableFields = ["eventId", "type", "date", "metrics", "demographics"];
    updatableFields.forEach((key) => {
      if (req.body[key]) {
        analytics[key] = ["metrics", "demographics"].includes(key)
          ? JSON.parse(req.body[key])
          : req.body[key];
      }
    });

    await analytics.save();
    res.status(200).json({ message: "Analytics updated successfully", analytics });
  } catch (err) {
    res.status(500).json({ message: "Internal server error", error: err.message });
  }
};


// Delete analytics
exports.deleteAnalytics = async (req, res) => {
  try {
    const { analyticsId } = req.params;
    const userId = req.user._id;

    const organizer = await Organizer.findOne({ userId });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const analytics = await Analytics.findOneAndDelete({
      _id: analyticsId,
      organizerId: organizer._id
    });

    if (!analytics) return res.status(404).json({ message: "Analytics not found" });

    res.status(200).json({ message: "Analytics deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};


// Get analytics (filtered)
exports.getAnalytics = async (req, res) => {
  try {
    const userId = req.user._id;
    const { eventId, type, date } = req.query;

    const organizer = await Organizer.findOne({ userId });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const filter = { organizerId: organizer._id };
    if (eventId) filter.eventId = eventId;
    if (type) filter.type = type;
    if (date) {
      const d = new Date(date);
      filter.date = {
        $gte: new Date(d.setUTCHours(0, 0, 0, 0)),
        $lte: new Date(d.setUTCHours(23, 59, 59, 999))
      };
    }

    const results = await Analytics.find(filter).sort({ date: -1 });
    res.status(200).json({ count: results.length, analytics: results });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
//  GET Organizer Dashboard Analytics
exports.getOrganizerAnalytics = async (req, res) => {
  try {
    const userId = req.user._id;
    const organizer = await Organizer.findOne({ userId });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const { startDate, endDate, eventId } = req.query;
    
    const filter = { organizerId: organizer._id };
    if (eventId) filter.eventId = eventId;
    if (startDate && endDate) {
      filter.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const analytics = await Analytics.find(filter).sort({ date: -1 });

    // Calculate summary statistics
    const summary = {
      totalRevenue: analytics.reduce((sum, a) => sum + (a.metrics.revenue || 0), 0),
      totalTicketsSold: analytics.reduce((sum, a) => sum + (a.metrics.ticketsSold || 0), 0),
      totalVisitors: analytics.reduce((sum, a) => sum + (a.metrics.visitors || 0), 0),
      averageConversionRate: analytics.length > 0 
        ? analytics.reduce((sum, a) => sum + (a.metrics.conversionRate || 0), 0) / analytics.length 
        : 0
    };

    res.status(200).json({
      success: true,
      summary,
      analytics,
      count: analytics.length
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
