const mongoose = require("mongoose");
const analyticsSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  organizerId: { type: mongoose.Schema.Types.ObjectId, ref: "Organizer", required: true },
  type: {
    type: String,
    enum: ["daily_sales", "traffic", "conversion", "demographics"],
    required: true
  },
  date: { type: Date, required: true },

  metrics: { type: Object, required: true },      
  demographics: { type: Object },                 // Optional

  createdAt: { type: Date, default: Date.now }
});

analyticsSchema.index({ eventId: 1 });
analyticsSchema.index({ organizerId: 1 });
analyticsSchema.index({ type: 1 });
analyticsSchema.index({ date: 1 });

module.exports = mongoose.model("Analytics", analyticsSchema);
