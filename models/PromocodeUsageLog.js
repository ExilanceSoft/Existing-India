// FILE: models/PromocodeUsageLog.js

const mongoose = require("mongoose");

const usageLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  promocodeId: { type: mongoose.Schema.Types.ObjectId, ref: "Promocode", required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  ticketTypeId: { type: mongoose.Schema.Types.ObjectId, ref: "TicketType" },
  usedAt: { type: Date, default: Date.now }
});

usageLogSchema.index({ userId: 1, promocodeId: 1 });

module.exports = mongoose.model("PromocodeUsageLog", usageLogSchema);