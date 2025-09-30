const mongoose = require("mongoose");
const mongoosePaginate = require('mongoose-paginate-v2');
const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  organizerId: { type: mongoose.Schema.Types.ObjectId, ref: "Organizer", required: true },
  refundRequests: [
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      reason: String,
      status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
      requestedAt: { type: Date, default: Date.now },
      respondedAt: Date,
      responseMessage: String
    }
  ]
,  
  items: [
    {
      ticketTypeId: { type: mongoose.Schema.Types.ObjectId, ref: "TicketType", required: true },
      ticketTypeName: { type: String },
      quantity: { type: Number, required: true },
      unitPrice: { type: Number, required: true },
      totalPrice: { type: Number, required: true },
      attendees: [
        {
          firstName: String,
          lastName: String,
          email: String,
          customFields: mongoose.Schema.Types.Mixed
        }
      ]
    }
  ],
  pricing: {
    subtotal: Number,
    fees: Number,
    taxes: Number,
    discount: Number,
    total: Number,
    currency: { type: String, default: "USD" }
  },
  payment: {
    method: String,
    processor: String,
    transactionId: String,
    status: { type: String, enum: ["pending", "completed", "failed", "refunded"], default: "pending" },
    paidAt: Date,
    refunds: [
      {
        amount: Number,
        reason: String,
        refundedAt: Date,
        refundId: String
      }
    ]
  },
  billing: {
    firstName: String,
    lastName: String,
    email: String,
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  },
  promoCode: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "PromoCode",
    required: false
  },
  status: { type: String, enum: ["pending", "confirmed", "cancelled", "refunded"], default: "pending" },
  tickets: [{ type: mongoose.Schema.Types.ObjectId, ref: "Ticket" }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

orderSchema.plugin(mongoosePaginate);

orderSchema.index({ userId: 1 });
orderSchema.index({ eventId: 1 });
orderSchema.index({ organizerId: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ orderNumber: 1 }, { unique: true });
orderSchema.index({ createdAt: 1 });
orderSchema.index({ "payment.transactionId": 1 });

module.exports = mongoose.model("Order", orderSchema);