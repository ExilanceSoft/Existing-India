const mongoose = require("mongoose");

// Restrictions Schema
const RestrictionsSchema = new mongoose.Schema({
    minOrderValue: { type: Number, default: 0 },
    maxDiscount: { type: Number, default: 0 },
    usageLimit: { type: Number, default: 0 },
    usageCount: { type: Number, default: 0 },
    userLimit: { type: Number, default: 1 },
    ticketTypes: [{ type: mongoose.Schema.Types.ObjectId, ref: "TicketType" }],
    firstTimeUsersOnly: { type: Boolean, default: false }
}, { _id: false });

// Validity Schema
const ValiditySchema = new mongoose.Schema({
    validFrom: { type: Date, required: true },
    validTo: { type: Date, required: true }
}, { _id: false });

// PromoCode Schema
const PromoCodeSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true },
    type: { type: String, enum: ["percentage", "fixed_amount", "free_shipping"], required: true },
    value: { type: Number, required: true },
    restrictions: RestrictionsSchema,
    validity: ValiditySchema,
    status: { type: String, enum: ["active", "inactive", "expired", "used_up"], default: "active" },
    createdAt: { type: Date, default: Date.now, select: true },
    updatedAt: { type: Date, default: Date.now, select: true }
});

// Update updatedAt on save
PromoCodeSchema.pre('save', function(next) {
    this.updatedAt = new Date();
    next();
});

module.exports = mongoose.model("PromoCode", PromoCodeSchema);
