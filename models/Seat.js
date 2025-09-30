// models/Seat.js
const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  sectionId: { type: mongoose.Schema.Types.ObjectId, ref: "SeatSection", required: true },
  ticketTypeId: { type: mongoose.Schema.Types.ObjectId, ref: "TicketType" },
  
  // Seat identification
  row: { type: String, required: true }, // "A", "B", "C", etc.
  number: { type: Number, required: true }, // 1, 2, 3, etc.
  seatLabel: { type: String, required: true }, // "A1", "A2", "B1", etc.
  
  // Seat properties
  type: { 
    type: String, 
    enum: ["standard", "premium", "vip", "handicap", "companion"], 
    default: "standard" 
  },
  status: { 
    type: String, 
    enum: ["available", "reserved", "sold", "blocked", "maintenance"], 
    default: "available" 
  },
  
  // Pricing (can override ticket type pricing)
  pricing: {
    basePrice: Number,
    fees: Number,
    totalPrice: Number,
    currency: { type: String, default: "USD" }
  },
  
  // Reservation tracking
  reservedUntil: Date,
  reservedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
  
  // Seat characteristics
  characteristics: {
    hasExtraLegroom: { type: Boolean, default: false },
    isAisleSeat: { type: Boolean, default: false },
    isFrontRow: { type: Boolean, default: false },
    hasRestrictedView: { type: Boolean, default: false }
  }
}, { timestamps: true });

seatSchema.index({ eventId: 1, seatLabel: 1 }, { unique: true });
seatSchema.index({ eventId: 1, status: 1 });
seatSchema.index({ eventId: 1, sectionId: 1 });
seatSchema.index({ reservedUntil: 1 }, { expireAfterSeconds: 0 }); // Auto-remove expired reservations

module.exports = mongoose.model("Seat", seatSchema);