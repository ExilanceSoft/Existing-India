const Promocode = require("../models/Promocode");
const Organizer = require("../models/Organizer");
const Event= require("../models/Event");
const mongoose = require("mongoose");


// CREATE PROMOCODE
exports.createPromocode = async (req, res) => {
  try {
    // Authentication and authorization
    const userId = req.user._id;
    const organizer = await Organizer.findOne({ userId }).select('_id status');
    
    if (!organizer) {
      return res.status(403).json({ message: "Organizer account not found" });
    }
    if (organizer.status !== "active") {
      return res.status(403).json({ message: "Organizer account is not active" });
    }

    // Input validation - updated to check for separate date fields
    const requiredFields = ['code', 'name', 'type', 'value', 'eventId', 'validFrom', 'validTo'];
    const missingFields = requiredFields.filter(field => !req.body[field]);
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        message: "Missing required fields",
        missingFields
      });
    }

    // Prepare the data object with proper structure
    const data = { 
      ...req.body,
      organizerId: organizer._id,
      // Convert separate date fields into validity object
      validity: {
        validFrom: req.body.validFrom,
        validTo: req.body.validTo
      }
    };

    // Type validation
    if (isNaN(parseFloat(data.value))) {
      return res.status(400).json({ message: "Value must be a number" });
    }
    data.value = parseFloat(data.value);

    // Validate promocode type
    const validTypes = ["percentage", "fixed_amount", "free_shipping"];
    if (!validTypes.includes(data.type)) {
      return res.status(400).json({ 
        message: "Invalid promocode type",
        validTypes
      });
    }

    // Validate dates
    const validFrom = new Date(data.validity.validFrom);
    const validTo = new Date(data.validity.validTo);
    
    if (isNaN(validFrom.getTime()) || isNaN(validTo.getTime())) {
      return res.status(400).json({ message: "Invalid date format" });
    }
    
    if (validFrom >= validTo) {
      return res.status(400).json({ message: "validTo must be after validFrom" });
    }

    // Check if event exists and belongs to organizer
    const event = await Event.findOne({
      _id: data.eventId,
      organizerId: organizer._id
    }).select('_id');
    
    if (!event) {
      return res.status(404).json({ message: "Event not found or doesn't belong to organizer" });
    }

    // Check for duplicate promocode
    const existingCode = await Promocode.findOne({ code: data.code });
    if (existingCode) {
      return res.status(409).json({ message: "Promocode already exists" });
    }

    // Handle restrictions if provided
    if (req.body.minOrderValue || req.body.maxDiscount || req.body.usageLimit) {
      data.restrictions = {
        ...(req.body.minOrderValue && { minOrderValue: parseFloat(req.body.minOrderValue) }),
        ...(req.body.maxDiscount && { maxDiscount: parseFloat(req.body.maxDiscount) }),
        ...(req.body.usageLimit && { usageLimit: parseInt(req.body.usageLimit) }),
        ...(req.body.userLimit && { userLimit: parseInt(req.body.userLimit) }),
        ...(req.body.ticketTypes && { ticketTypes: req.body.ticketTypes.split(',').map(id => id.trim()) }),
        ...(req.body.firstTimeUsersOnly && { firstTimeUsersOnly: req.body.firstTimeUsersOnly === 'true' })
      };
    }

    // Create the promocode
    const newPromocode = new Promocode({
      ...data,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await newPromocode.save();

    // Return success response
    res.status(201).json({
      success: true,
      message: "Promocode created successfully",
      data: newPromocode
    });

  } catch (err) {
    console.error("Promocode creation error:", err);
    
    if (err.code === 11000) {
      return res.status(409).json({ 
        message: "Promocode with this code already exists",
        field: err.keyValue
      });
    }
    
    if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map(el => el.message);
      return res.status(400).json({
        message: "Validation failed",
        errors
      });
    }
    
    res.status(500).json({ 
      message: "Internal server error",
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};


//GET ALL PROMOCODES
exports.getMyPromocodes = async (req, res) => {
  try {
    const organizer = await Organizer.findOne({ userId: req.user._id });
    
    if (!organizer) {
      return res.status(404).json({ message: "Organizer not found" });
    }
    
    if (organizer.status !== "active") {
      return res.status(403).json({ message: "Organizer account is not active" });
    }

    const promocodes = await Promocode.find({ organizerId: organizer._id })
      .populate('eventId', 'title') 
      .populate({
        path: 'restrictions.ticketTypes',
        select: 'name' 
      })
      .sort({ createdAt: -1 });
    
    res.status(200).json({ count: promocodes.length, promocodes });
  } catch (err) {
    console.error("Fetch promocodes error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

//DELETE PROMOCODE
exports.deletePromocode = async (req, res) => {
  try {
    const { id } = req.params;
    const organizer = await Organizer.findOne({ userId: req.user._id });
    
    if (!organizer) {
      return res.status(403).json({ message: "Organizer account not found" });
    }

    const promocode = await Promocode.findOneAndDelete({ 
      _id: id, 
      organizerId: organizer._id 
    });

    if (!promocode) {
      return res.status(404).json({ message: "Promocode not found" });
    }

    res.status(200).json({ 
      success: true,
      message: "Promocode deleted successfully" 
    });

  } catch (err) {
    console.error("Delete promocode error:", err);
    res.status(500).json({ 
      message: "Internal server error",
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};


//GET PROMOCODE BY ID
exports.getPromocodeById = async (req, res) => {
  try {
    // Validate promocode ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid promocode ID format" });
    }

    const promocode = await Promocode.findById(req.params.id)
      .populate('eventId', 'title date venue status') // Basic event info
      .populate('organizerId', 'name email status') // Basic organizer info
      .populate('restrictions.ticketTypes', 'name price'); // Ticket types info

    // Check if promocode exists
    if (!promocode) {
      return res.status(404).json({ message: "Promocode not found" });
    }

    // Check if the requesting user is the organizer who created this promocode
    const organizer = await Organizer.findOne({ userId: req.user._id });
    if (!organizer || !promocode.organizerId.equals(organizer._id)) {
      return res.status(403).json({ message: "Unauthorized access to this promocode" });
    }

    // Check organizer status
    if (organizer.status !== "active") {
      return res.status(403).json({ message: "Organizer account is not active" });
    }

    // Add additional calculated fields
    const enrichedPromocode = {
      ...promocode.toObject(),
      isExpired: new Date() > promocode.validity.validTo,
      isUsageLimitReached: promocode.restrictions.usageLimit 
        ? promocode.restrictions.usageCount >= promocode.restrictions.usageLimit 
        : false,
      remainingUses: promocode.restrictions.usageLimit 
        ? promocode.restrictions.usageLimit - promocode.restrictions.usageCount 
        : 'unlimited',
      validityStatus: getValidityStatus(promocode.validity)
    };

    res.status(200).json(enrichedPromocode);
  } catch (err) {
    console.error("Fetch promocode by ID error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// Helper function to determine validity status
function getValidityStatus(validity) {
  const now = new Date();
  if (now < validity.validFrom) return "scheduled";
  if (now > validity.validTo) return "expired";
  return "active";
}


//UPDATE PROMOCODE
exports.updatePromocode = async (req, res) => {
  try {
    // Validate ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid promocode ID format" });
    }

    const organizer = await Organizer.findOne({ userId: req.user._id });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });
    if (organizer.status !== "active") {
      return res.status(403).json({ message: "Organizer account is not active" });
    }

    const promocode = await Promocode.findOne({ _id: req.params.id, organizerId: organizer._id });
    if (!promocode) return res.status(404).json({ message: "Promocode not found" });

    const data = req.body;
    const errors = [];

    // Validate updatable fields
    if (data.name && (typeof data.name !== 'string' || data.name.trim().length < 2)) {
      errors.push("Name must be at least 2 characters long");
    }

    if (data.type && !["percentage", "fixed_amount", "free_shipping"].includes(data.type)) {
      errors.push("Invalid promocode type");
    }

    if (data.value && (isNaN(data.value) || data.value < 0)) {
      errors.push("Value must be a positive number");
    }

    if (data.status && !["active", "inactive", "expired", "used_up"].includes(data.status)) {
      errors.push("Invalid status");
    }

    // Validate validity object
    if (data.validity) {
      try {
        const validity = typeof data.validity === 'string' ? JSON.parse(data.validity) : data.validity;
        
        if (!validity.validFrom || !validity.validTo) {
          errors.push("Validity must contain both validFrom and validTo");
        } else if (new Date(validity.validFrom) >= new Date(validity.validTo)) {
          errors.push("validTo must be after validFrom");
        }
      } catch (e) {
        errors.push("Invalid validity format");
      }
    }

    // Validate restrictions object
    if (data.restrictions) {
      try {
        const restrictions = typeof data.restrictions === 'string' ? JSON.parse(data.restrictions) : data.restrictions;
        
        if (restrictions.minOrderValue && isNaN(restrictions.minOrderValue)) {
          errors.push("minOrderValue must be a number");
        }
        if (restrictions.maxDiscount && isNaN(restrictions.maxDiscount)) {
          errors.push("maxDiscount must be a number");
        }
        if (restrictions.usageLimit && !Number.isInteger(restrictions.usageLimit)) {
          errors.push("usageLimit must be an integer");
        }
        if (restrictions.userLimit && !Number.isInteger(restrictions.userLimit)) {
          errors.push("userLimit must be an integer");
        }
      } catch (e) {
        errors.push("Invalid restrictions format");
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ message: "Validation failed", errors });
    }

    // Apply updates
    ["name", "value", "type", "eventId", "validity", "restrictions", "status"].forEach((key) => {
      if (data[key]) {
        promocode[key] = ["validity", "restrictions"].includes(key) && typeof data[key] === "string"
          ? JSON.parse(data[key])
          : data[key];
      }
    });

    promocode.updatedAt = new Date();
    await promocode.save();
    
    res.status(200).json({ message: "Promocode updated successfully", promocode });
  } catch (err) {
    console.error("Update promocode error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};



// ✅ GET ALL ADMIN PROMOCODES
exports.getAllAdminPromocodes = async (req, res) => {
  try {
    const promocodes = await Promocode.find()
      .populate("organizerId", "organizationName status")
      .populate("eventId", "title date venue status")
      .populate("restrictions.ticketTypes", "name price")
      .sort({ createdAt: -1 });

    res.status(200).json({ count: promocodes.length, promocodes });
  } catch (err) {
    console.error("Admin fetch all promocodes error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// ✅ GET ADMIN PROMOCODES BY ORGANIZER
exports.getAdminPromocodesByOrganizer = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.organizerId)) {
      return res.status(400).json({ message: "Invalid organizer ID format" });
    }

    const promocodes = await Promocode.find({ organizerId: req.params.organizerId })
      .populate("eventId", "title date venue status")
      .populate("restrictions.ticketTypes", "name price")
      .sort({ createdAt: -1 });

    res.status(200).json({ count: promocodes.length, promocodes });
  } catch (err) {
    console.error("Admin fetch promocodes by organizer error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// ✅ GET ADMIN PROMOCODES BY EVENT
exports.getAdminPromocodesByEvent = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.eventId)) {
      return res.status(400).json({ message: "Invalid event ID format" });
    }

    const promocodes = await Promocode.find({ eventId: req.params.eventId })
      .populate("organizerId", "organizationName status")
      .populate("restrictions.ticketTypes", "name price")
      .sort({ createdAt: -1 });

    res.status(200).json({ count: promocodes.length, promocodes });
  } catch (err) {
    console.error("Admin fetch promocodes by event error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// ✅ GET ADMIN PROMOCODE BY ID
exports.getAdminPromocodeById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid promocode ID format" });
    }

    const promocode = await Promocode.findById(req.params.id)
      .populate("eventId", "title date venue status")
      .populate("organizerId", "organizationName email status")
      .populate("restrictions.ticketTypes", "name price");

    if (!promocode) {
      return res.status(404).json({ message: "Promocode not found" });
    }

    res.status(200).json(promocode);
  } catch (err) {
    console.error("Admin fetch promocode by ID error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// ✅ UPDATE ADMIN PROMOCODE BY ID
exports.updateAdminPromocodeById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid promocode ID format" });
    }

    const data = { ...req.body };
    const errors = [];

    // ❌ Prevent updating IDs
    delete data.eventId;
    delete data.organizerId;

    // Parse nested JSON fields if sent as strings in multipart
    if (data.validity && typeof data.validity === "string") {
      try {
        data.validity = JSON.parse(data.validity);
      } catch {
        errors.push("Invalid validity JSON format");
      }
    }
    if (data.restrictions && typeof data.restrictions === "string") {
      try {
        data.restrictions = JSON.parse(data.restrictions);
      } catch {
        errors.push("Invalid restrictions JSON format");
      }
    }

    // Validations
    if (data.name && (typeof data.name !== "string" || data.name.trim().length < 2)) {
      errors.push("Name must be at least 2 characters long");
    }
    if (data.type && !["percentage", "fixed_amount", "free_shipping"].includes(data.type)) {
      errors.push("Invalid promocode type");
    }
    if (data.value && (isNaN(data.value) || data.value < 0)) {
      errors.push("Value must be a positive number");
    }
    if (data.status && !["active", "inactive", "expired", "used_up"].includes(data.status)) {
      errors.push("Invalid status");
    }
    if (data.validity) {
      if (!data.validity.validFrom || !data.validity.validTo) {
        errors.push("Validity must contain both validFrom and validTo");
      } else if (new Date(data.validity.validFrom) >= new Date(data.validity.validTo)) {
        errors.push("validTo must be after validFrom");
      }
    }
    if (data.restrictions) {
      if (data.restrictions.minOrderValue && isNaN(data.restrictions.minOrderValue)) {
        errors.push("minOrderValue must be a number");
      }
      if (data.restrictions.maxDiscount && isNaN(data.restrictions.maxDiscount)) {
        errors.push("maxDiscount must be a number");
      }
      if (data.restrictions.usageLimit && !Number.isInteger(data.restrictions.usageLimit)) {
        errors.push("usageLimit must be an integer");
      }
      if (data.restrictions.userLimit && !Number.isInteger(data.restrictions.userLimit)) {
        errors.push("userLimit must be an integer");
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ message: "Validation failed", errors });
    }

    // ✅ Update promocode
    const promocode = await Promocode.findByIdAndUpdate(
      req.params.id,
      { ...data, updatedAt: new Date() },
      { new: true }
    );

    if (!promocode) {
      return res.status(404).json({ message: "Promocode not found" });
    }

    res.status(200).json({ message: "Promocode updated successfully", promocode });
  } catch (err) {
    console.error("Admin update promocode error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};



// ✅ DELETE ADMIN PROMOCODE BY ID
exports.deleteAdminPromocodeById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid promocode ID format" });
    }

    const promocode = await Promocode.findByIdAndDelete(req.params.id);

    if (!promocode) {
      return res.status(404).json({ message: "Promocode not found" });
    }

    res.status(200).json({ success: true, message: "Promocode deleted successfully" });
  } catch (err) {
    console.error("Admin delete promocode error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

