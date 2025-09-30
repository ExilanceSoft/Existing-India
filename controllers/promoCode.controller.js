const PromoCode = require("../models/promoCode.model");

// Create a promo code
exports.createPromoCode = async (req, res) => {
    try {
        console.log("[CREATE PROMO] Logged-in user:", req.user);

        const data = { ...req.body };

        // Organizer user
        if (req.user.roles.includes("organizer") && !req.user.roles.includes("admin")) {
            console.log("[CREATE PROMO] User is Organizer");

            // Check organizer profile is active
            if (req.user.status !== "active") {
                console.log("[CREATE PROMO] Organizer profile is not active");
                return res.status(403).json({ message: "Organizer profile is not active" });
            }

            data.organizerId = req.user._id;
            console.log("[CREATE PROMO] Assigned organizerId:", data.organizerId);
        }

        // Admin user
        if (req.user.roles.includes("admin")) {
            console.log("[CREATE PROMO] User is Admin");

            if (!data.organizerId) {
                console.log("[CREATE PROMO] Admin did not select organizer");
                return res.status(400).json({ message: "Please select organizer" });
            }

            // Check selected organizer exists and is active
            const organizer = await User.findOne({ _id: data.organizerId, roles: "organizer" });
            if (!organizer) {
                console.log("[CREATE PROMO] Organizer not found:", data.organizerId);
                return res.status(404).json({ message: "Organizer not found" });
            }
            if (organizer.status !== "active") {
                console.log("[CREATE PROMO] Organizer profile is not active:", organizer.status);
                return res.status(403).json({ message: "Organizer profile is not active" });
            }

            console.log("[CREATE PROMO] Admin selected organizer:", data.organizerId);
        }

        const promoCode = new PromoCode(data);
        await promoCode.save();

        console.log("[CREATE PROMO] Promo code created:", promoCode._id);

        res.status(201).json(promoCode);
    } catch (err) {
        console.error("[CREATE PROMO] Error:", err.message);
        res.status(400).json({ error: err.message });
    }
};

// Get all promo codes for an event
// Get all promo codes for an event
exports.getPromoCodesByEvent = async (req, res) => {
    try {
        const promoCodes = await PromoCode.find({ eventId: req.params.eventId })
            .populate("eventId", "title")                           // Event title
            .populate("organizerId", "profile.firstName profile.lastName email") // User (organizer)
            .populate("restrictions.ticketTypes", "name")           // Ticket type name
            .sort({ createdAt: -1 });

        res.json(promoCodes);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
// Get promo code by ID
exports.getPromoCodeById = async (req, res) => {
    try {
        const promoCode = await PromoCode.findById(req.params.id);
        if (!promoCode) return res.status(404).json({ error: "Promo code not found" });
        res.json(promoCode);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Update promo code
exports.updatePromoCode = async (req, res) => {
    try {
        console.log("[UPDATE PROMO] Logged-in user:", req.user);

        const { createdAt, updatedAt, ...data } = req.body;

        // Organizer user cannot change organizerId
        if (req.user.roles.includes("organizer") && !req.user.roles.includes("admin")) {
            data.organizerId = req.user._id;
            console.log("[UPDATE PROMO] Organizer update, set organizerId:", data.organizerId);
        }

        // Admin user can update organizerId
        if (req.user.roles.includes("admin") && data.organizerId) {
            console.log("[UPDATE PROMO] Admin updating organizerId:", data.organizerId);

            const organizer = await User.findOne({ _id: data.organizerId, roles: "organizer" });
            if (!organizer) {
                console.log("[UPDATE PROMO] Organizer not found:", data.organizerId);
                return res.status(404).json({ message: "Organizer not found" });
            }
            if (organizer.status !== "active") {
                console.log("[UPDATE PROMO] Organizer profile is not active:", organizer.status);
                return res.status(403).json({ message: "Organizer profile is not active" });
            }
        }

        const promoCode = await PromoCode.findByIdAndUpdate(req.params.id, data, { 
            new: true, 
            runValidators: true 
        });

        if (!promoCode) {
            console.log("[UPDATE PROMO] Promo code not found:", req.params.id);
            return res.status(404).json({ error: "Promo code not found" });
        }

        console.log("[UPDATE PROMO] Promo code updated:", promoCode._id);
        res.json(promoCode);
    } catch (err) {
        console.error("[UPDATE PROMO] Error:", err.message);
        res.status(400).json({ error: err.message });
    }
};

// Delete promo code
exports.deletePromoCode = async (req, res) => {
    try {
        const promoCode = await PromoCode.findByIdAndDelete(req.params.id);
        if (!promoCode) return res.status(404).json({ error: "Promo code not found" });
        res.json({ message: "Promo code deleted successfully" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Update promo code status
exports.updatePromoCodeStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!["active", "inactive", "expired", "used_up"].includes(status)) {
            return res.status(400).json({ error: "Invalid status value" });
        }

        const promoCode = await PromoCode.findByIdAndUpdate(req.params.id, { status }, { new: true });
        if (!promoCode) return res.status(404).json({ error: "Promo code not found" });

        res.json(promoCode);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
};
