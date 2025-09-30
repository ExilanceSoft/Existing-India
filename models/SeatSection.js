// models/SeatSection.js
const mongoose = require("mongoose");

const seatSectionSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  name: { type: String, required: true }, // "Orchestra", "Balcony", "VIP Lounge"
  description: String,
  
  // Section layout
  rows: [String], // ["A", "B", "C", ...]
  seatsPerRow: Number,
  
  // Pricing category
  category: { 
    type: String, 
    enum: ["standard", "premium", "vip", "economy"],
    default: "standard"
  },
  
  // Visual properties for seating chart
  displayProps: {
    color: String,
    position: {
      x: Number,
      y: Number
    },
    width: Number,
    height: Number
  },
  
  // Access restrictions
  access: {
    requiresSpecialAccess: { type: Boolean, default: false },
    minAge: Number,
    maxAge: Number
  }
}, { timestamps: true });

module.exports = mongoose.model("SeatSection", seatSectionSchema);