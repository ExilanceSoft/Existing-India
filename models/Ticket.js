const mongoose = require("mongoose");

const transferHistorySchema = new mongoose.Schema({
  fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  toUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  transferredAt: { type: Date, default: Date.now },
  reason: String
});

const ticketSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    ticketTypeId: { type: mongoose.Schema.Types.ObjectId, ref: "TicketType", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    seat: {
      seatId: { type: mongoose.Schema.Types.ObjectId, ref: "Seat" },
      seatLabel: String,
      row: String,
      number: Number,
      section: String,
      sectionName: String
    },
    ticketNumber: { type: String, required: true, unique: true },
    qrCode: { type: String, required: true, unique: true },
    barcode: { type: String },

    pricing: {
      basePrice: Number,
      fees: Number,
      totalPrice: Number,
      currency: { type: String, default: "USD" }
    },

    attendee: {
      firstName: String,
      lastName: String,
      email: String,
      phone: String,
      customFields: {}
    },

    event: {
      title: String,
      date: Date,
      location: String
    },

    ticketType: {
      name: String,
      description: String
    },

    transfer: {
      transferable: { type: Boolean, default: true },
      transferHistory: [transferHistorySchema]
    },

    checkin: {
      checkedIn: { type: Boolean, default: false },
      checkedInAt: Date,
      checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      checkInLocation: String
    },

    status: { type: String, enum: ["active", "cancelled", "refunded", "transferred", "used"], default: "active" }
  },
  { timestamps: true }
);

ticketSchema.index({ eventId: 1 });
ticketSchema.index({ ticketTypeId: 1 });
ticketSchema.index({ userId: 1 });
ticketSchema.index({ orderId: 1 });
ticketSchema.index({ status: 1 });
ticketSchema.index({ qrCode: 1 }, { unique: true });
ticketSchema.index({ createdAt: 1 });

module.exports = mongoose.model("Ticket", ticketSchema);
