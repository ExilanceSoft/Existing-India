const mongoose = require('mongoose');

// Tier Pricing Schema
const TierPricingSchema = new mongoose.Schema({
    tier: { type: Number, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true },
    sold: { type: Number, default: 0 }
}, { _id: false });

// Pricing Schema
const PricingSchema = new mongoose.Schema({
    basePrice: { type: Number, required: true },
    currency: { type: String, required: true, default: 'USD' },
    fees: {
        serviceFee: { type: Number, default: 0 },
        processingFee: { type: Number, default: 0 },
        taxes: { type: Number, default: 0 }
    },
    totalPrice: { type: Number },
    tierPricing: [TierPricingSchema]
}, { _id: false });

// Availability Schema
const AvailabilitySchema = new mongoose.Schema({
    totalQuantity: { type: Number, required: true },
    soldQuantity: { type: Number, default: 0 },
    reservedQuantity: { type: Number, default: 0 },
    availableQuantity: { type: Number },
    salesStart: { type: Date, required: true },
    salesEnd: { type: Date, required: true },
    unlimitedQuantity: { type: Boolean, default: false }
}, { _id: false });

// Restrictions Schema
const RestrictionsSchema = new mongoose.Schema({
    minQuantity: { type: Number, default: 1 },
    maxQuantity: { type: Number, default: 8 },
    requiresApproval: { type: Boolean, default: false },
    hiddenUntilDate: { type: Date, default: null }
}, { _id: false });
// TicketType Schema
const TicketTypeSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    category: { type: String, enum: ['general', 'vip', 'early_bird', 'group'], default: 'general' },
    pricing: PricingSchema,
    availability: AvailabilitySchema,
    restrictions: RestrictionsSchema,
    benefits: [String],
    customForms: [{ type: mongoose.Schema.Types.ObjectId, ref: "CustomForm" }], // reference full form
    status: { type: String, enum: ['active', 'paused', 'sold_out', 'cancelled'], default: 'active' },
    sortOrder: { type: Number, default: 1 },
    createdAt: { type: Date, default: Date.now, select: true },
    updatedAt: { type: Date, default: Date.now, select: true }
});
// Auto-calculate price and available quantity
TicketTypeSchema.pre('save', function (next) {
    if (this.pricing) {
        const fees = this.pricing.fees || {};
        this.pricing.totalPrice = this.pricing.basePrice + (fees.serviceFee || 0) + (fees.processingFee || 0) + (fees.taxes || 0);
    }
    if (this.availability) {
        this.availability.availableQuantity = this.availability.unlimitedQuantity
            ? Infinity
            : this.availability.totalQuantity - this.availability.soldQuantity - this.availability.reservedQuantity;
    }
    this.updatedAt = new Date();
    next();
});

module.exports = mongoose.model('TicketType', TicketTypeSchema);
