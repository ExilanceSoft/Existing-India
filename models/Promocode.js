const mongoose = require("mongoose");
const promocodeSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  organizerId: { type: mongoose.Schema.Types.ObjectId, ref: "Organizer", required: true },
  name: { type: String, required: true },
  type: { type: String, enum: ["percentage", "fixed_amount", "free_shipping"], required: true },
  value: { type: Number, required: true },
  restrictions: {
    minOrderValue: Number,
    maxDiscount: Number,
    usageLimit: Number,
    usageCount: { type: Number, default: 0 },
    userLimit: Number,
    ticketTypes: [{ type: mongoose.Schema.Types.ObjectId, ref: "TicketType" }],
    firstTimeUsersOnly: { type: Boolean, default: false }
  },
  validity: {
    validFrom: { type: Date, required: true },
    validTo: { type: Date, required: true }
  },
  status: { type: String, enum: ["active", "inactive", "expired", "used_up"], default: "active" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model("Promocode", promocodeSchema);
