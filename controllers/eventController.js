// ===========================
// controllers/eventController.js
// ===========================

const Event = require("../models/Event");
const Organizer = require("../models/Organizer");
const TicketType = require("../models/TicketType");
const slugify = require("slugify");
const mongoose = require("mongoose");
const Ticket = require("../models/Ticket");
const generateQRCode = require("../utils/generateQrCode");
const shortid = require("shortid");


const safeParse = (input, fallback) => {
  try {
    return typeof input === "string" ? JSON.parse(input) : input || fallback;
  } catch {
    return fallback;
  }
};

const parseArray = (input) => {
  if (typeof input === "string") {
    try {
      return JSON.parse(input);
    } catch {
      return input.split(",").map(i => i.trim()).filter(Boolean);
    }
  }
  return Array.isArray(input) ? input : [];
};
const parseArrayFromForm = (value) => {
  if (!value) return [];
  
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
      // If it's a string but not JSON array, treat as comma-separated
      return value.split(',').map(v => v.trim()).filter(Boolean);
    } catch {
      // If JSON parsing fails, treat as comma-separated string
      return value.split(',').map(v => v.trim()).filter(Boolean);
    }
  }
  return Array.isArray(value) ? value : [];
};
exports.createEvent = async (req, res) => {
  try {
    console.log('=== CREATE EVENT STARTED ===');
    console.log('Request user:', req.user);
    console.log('Request body:', req.body);
    console.log('Request files:', req.files);

    const userId = req.user._id;
    const organizer = await Organizer.findOne({ userId });
    
    console.log('Found organizer:', organizer);
    
    if (!organizer || organizer.status !== "active") {
      console.log('Organizer not found or inactive');
      return res.status(403).json({ message: "Unauthorized" });
    }

    const {
      title, slug, description, shortDescription,
      dates, location, categories, tags,
      ageRestrictions, settings, seo, stats, status
    } = req.body;

    console.log('Parsed fields:', {
      title, slug, description: description?.substring(0, 50) + '...',
      categories, tags
    });

    // Validate required fields
    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    const eventSlug = slug ? slugify(slug, { lower: true }) : slugify(title, { lower: true });
    console.log('Generated slug:', eventSlug);

    // Parse location with better error handling
    let parsedLocation;
    try {
      parsedLocation = typeof location === 'string' ? JSON.parse(location) : location || {};
      console.log('Parsed location:', parsedLocation);
    } catch (error) {
      console.error('Location parsing error:', error);
      return res.status(400).json({ message: "Invalid location format. Must be valid JSON." });
    }

    // Validate coordinates
    if (!parsedLocation.coordinates || !Array.isArray(parsedLocation.coordinates.coordinates) || parsedLocation.coordinates.coordinates.length !== 2) {
      return res.status(400).json({ 
        message: "Missing or invalid location.coordinates field. Required format: { coordinates: { coordinates: [longitude, latitude] } }" 
      });
    }

    // Parse categories with better error handling
    let parsedCategories = [];
    if (categories) {
      try {
        if (typeof categories === 'string') {
          // Try to parse as JSON first
          try {
            const jsonParsed = JSON.parse(categories);
            parsedCategories = Array.isArray(jsonParsed) ? jsonParsed : categories.split(',').map(cat => cat.trim()).filter(Boolean);
          } catch {
            // If JSON parsing fails, treat as comma-separated string
            parsedCategories = categories.split(',').map(cat => cat.trim()).filter(Boolean);
          }
        } else if (Array.isArray(categories)) {
          parsedCategories = categories;
        }
        
        // Convert to ObjectIds with validation
        parsedCategories = parsedCategories.map(id => {
          if (mongoose.Types.ObjectId.isValid(id)) {
            return new mongoose.Types.ObjectId(id);
          } else {
            throw new Error(`Invalid category ID: ${id}`);
          }
        });
        
        console.log('Parsed categories:', parsedCategories);
      } catch (error) {
        console.error('Categories parsing error:', error);
        return res.status(400).json({ 
          message: `Invalid categories format: ${error.message}. Provide valid category IDs as array or comma-separated string.` 
        });
      }
    }

    // Parse other fields
    const parsedDates = safeParse(dates, {});
    const parsedAgeRestrictions = safeParse(ageRestrictions, {});
    const parsedSettings = safeParse(settings, {});
    const parsedSeo = safeParse(seo, {});
    const parsedStats = safeParse(stats, {});
    const parsedTags = parseArray(tags);

    console.log('Creating event with data:', {
      organizerId: organizer._id,
      title,
      slug: eventSlug,
      categoriesCount: parsedCategories.length,
      tagsCount: parsedTags.length
    });

    const event = await Event.create({
      organizerId: organizer._id,
      title,
      slug: eventSlug,
      description,
      shortDescription,
      images: req.files?.map((f, i) => ({
        url: `/api/uploads/events/${f.filename}`,
        alt: f.originalname,
        isPrimary: i === 0
      })) || [],
      dates: parsedDates,
      location: parsedLocation,
      categories: parsedCategories,
      tags: parsedTags,
      ageRestrictions: parsedAgeRestrictions,
      settings: parsedSettings,
      seo: parsedSeo,
      stats: parsedStats,
      status: status || "draft",
      organizer: {
        name: organizer.organizationName,
        logo: organizer.branding?.logo || "",
        slug: organizer.slug
      },
      createdAt: new Date(),
      updatedAt: new Date()
    });

    console.log('=== EVENT CREATED SUCCESSFULLY ===');
    console.log('Event ID:', event._id);
    console.log('Event slug:', event.slug);
    
    return res.status(201).json({ 
      message: "Event created successfully", 
      event: {
        _id: event._id,
        title: event.title,
        slug: event.slug,
        status: event.status,
        createdAt: event.createdAt
      } 
    });
    
  } catch (err) {
    console.error('=== EVENT CREATION ERROR ===');
    console.error('Error name:', err.name);
    console.error('Error message:', err.message);
    console.error('Error stack:', err.stack);
    
    // Handle duplicate key error (unique slug)
    if (err.code === 11000) {
      return res.status(400).json({ 
        message: "Event with this slug already exists. Please choose a different slug.",
        error: "Duplicate slug"
      });
    }
    
    // Handle validation errors
    if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map(error => error.message);
      return res.status(400).json({ 
        message: "Validation error", 
        errors 
      });
    }

    return res.status(500).json({ 
      message: "Server error", 
      error: err.message 
    });
  }
};

exports.updateEventByOrganizer = async (req, res) => {
  try {
    const { eventId } = req.params;
    const organizer = await Organizer.findOne({ userId: req.user._id });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const event = await Event.findOne({ _id: eventId, organizerId: organizer._id });
    if (!event) return res.status(404).json({ message: "Event not found" });

    const fields = [
      "title", "slug", "description", "shortDescription",
      "dates", "location", "categories", "tags",
      "ageRestrictions", "settings", "seo", "status"
    ];

    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        if (field === "categories") {
          // ✅ Convert to ObjectIds
          event.categories = parseArrayFromForm(req.body.categories).map(
            id => new mongoose.Types.ObjectId(id)
          );
        } else if (["dates", "location", "tags", "ageRestrictions", "settings", "seo"].includes(field)) {
          event[field] = safeParse(req.body[field]);
        } else {
          event[field] = req.body[field];
        }
      }
    });

    if (req.files?.length) {
      event.images = req.files.map((file, i) => ({
        url: `/api/uploads/events/${file.filename}`,
        alt: file.originalname,
        isPrimary: i === 0
      }));
    }

    event.updatedAt = new Date();
    await event.save();
    return res.status(200).json({ message: "Event updated", event });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};


exports.deleteEventByOrganizer = async (req, res) => {
  try {
    const { eventId } = req.params; // ✅ FIXED: match route param name
    const organizer = await Organizer.findOne({ userId: req.user._id });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const event = await Event.findOne({ _id: eventId, organizerId: organizer._id });
    if (!event) return res.status(404).json({ message: "Not found" });

    event.status = "deleted";
    event.updatedAt = new Date();
    await event.save();

    return res.status(200).json({ message: "Event cancelled successfully", eventId });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};


exports.getMyEvents = async (req, res) => {
  try {
    const organizer = await Organizer.findOne({ userId: req.user._id });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const events = await Event.find({ organizerId: organizer._id, status: { $ne: "deleted" } });
    return res.status(200).json({ events });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

// 📁 controllers/eventController.js (Only Updated createTicketType method)

exports.createTicketType = async (req, res) => {
  try {
    const organizer = await Organizer.findOne({ userId: req.user._id });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const { eventId } = req.params;
    const event = await Event.findOne({ _id: eventId, organizerId: organizer._id });
    if (!event) return res.status(404).json({ message: "Event not found" });

    const {
      name,
      description,
      category,
      pricing,
      availability,
      restrictions,
      benefits,
      customFields,
      status,
      sortOrder
    } = req.body;

    const parsedPricing = safeParse(pricing, {});
    const parsedAvailability = safeParse(availability, {});
    const parsedRestrictions = safeParse(restrictions, {});
    const parsedBenefits = parseArrayFromForm(benefits);
    const parsedCustomFields = parseArrayFromForm(customFields).map(id => new mongoose.Types.ObjectId(id));

    const ticket = await TicketType.create({
      eventId,
      name,
      description,
      category,
      pricing: parsedPricing,
      availability: parsedAvailability,
      restrictions: parsedRestrictions,
      benefits: parsedBenefits,
      customFields: parsedCustomFields,
      status: status || "active",
      sortOrder: Number(sortOrder) || 0,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    return res.status(201).json({ message: "Ticket created", ticket });
  } catch (err) {
    console.error("Ticket creation error:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};


exports.updateTicketType = async (req, res) => {
  try {
    const { eventId, ticketId } = req.params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(eventId) || !mongoose.Types.ObjectId.isValid(ticketId)) {
      return res.status(400).json({ message: "Invalid eventId or ticketId" });
    }

    // Get organizer based on authenticated user
    const organizer = await Organizer.findOne({ userId: req.user._id });
    if (!organizer) {
      return res.status(403).json({ message: "Unauthorized access" });
    }

    // Verify the event belongs to the organizer
    const event = await Event.findOne({ _id: eventId, organizerId: organizer._id });
    if (!event) {
      return res.status(404).json({ message: "Event not found or access denied" });
    }

    // Find the ticket type
    const ticket = await TicketType.findOne({ _id: ticketId, eventId });
    if (!ticket) {
      return res.status(404).json({ message: "Ticket type not found" });
    }

    // Allowed fields to update
    const fieldsToUpdate = [
      "name", "description", "category",
      "pricing", "availability", "restrictions",
      "benefits", "customFields", "status", "sortOrder"
    ];

    // Parse and apply updates
    fieldsToUpdate.forEach(field => {
      if (req.body[field] !== undefined) {
        const jsonFields = ["pricing", "availability", "restrictions", "benefits", "customFields"];
        const numberFields = ["sortOrder"];

        ticket[field] = jsonFields.includes(field)
          ? safeParse(req.body[field], ticket[field])
          : numberFields.includes(field)
            ? Number(req.body[field])
            : req.body[field];
      }
    });

    ticket.updatedAt = new Date();
    await ticket.save();

    return res.status(200).json({
      message: "Ticket type updated successfully",
      ticket
    });

  } catch (err) {
    console.error("Update Ticket Error:", err);
    return res.status(500).json({
      message: "Internal server error",
      error: err.message
    });
  }
};

exports.deleteTicketType = async (req, res) => {
  try {
    const { eventId, ticketId } = req.params;
    const organizer = await Organizer.findOne({ userId: req.user._id });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const ticket = await TicketType.findOne({ _id: ticketId, eventId });
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    ticket.status = "cancelled";
    ticket.updatedAt = new Date();
    await ticket.save();
    return res.status(200).json({ message: "Ticket cancelled", ticketId });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};
// controllers/eventController.js
// User-side: Get active ticket types for a given event (public API)
exports.getTicketsForEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: "Invalid Event ID" });
    }
    const event = await Event.findOne({
      _id: eventId,
      status: "active",
      "settings.visibility": "public"
    });

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found or inactive" });
    }

    const tickets = await TicketType.find({
      eventId,
      status: "active",
      "availability.salesStart": { $lte: new Date() },
      "availability.salesEnd": { $gte: new Date() }
    })
    .select("-__v -createdAt -updatedAt")
    .sort({ sortOrder: 1 })
    .lean();
    return res.status(200).json({
      success: true,
      event: {
        title: event.title,
        startDate: event.dates?.startDate,
        endDate: event.dates?.endDate,
        location: event.location
      },
      tickets
    });
  } catch (err) {
    console.error("Error fetching tickets for event:", err);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
};
exports.getAllTicketTypesByOrganizer = async (req, res) => {
  try {
    const { eventId } = req.params;
    const organizer = await Organizer.findOne({ userId: req.user._id });

    if (!organizer) {
      return res.status(403).json({ success: false, message: "Unauthorized organizer" });
    }

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: "Invalid event ID" });
    }

    const event = await Event.findOne({ _id: eventId, organizerId: organizer._id });
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found or not owned by organizer" });
    }

    const tickets = await TicketType.find({ eventId })
      .populate('eventId', 'title') // Populate event title in each ticket
      .sort({ sortOrder: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: tickets.length,
      event: {
        title: event.title,
        slug: event.slug
      },
      tickets
    });
  } catch (err) {
    console.error("Error fetching organizer ticket types:", err);
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

// 📌 Get a single ticket type by ID
exports.getTicketById = async (req, res) => {
  try {
    const { eventId, ticketId } = req.params;

    const ticket = await TicketType.findOne({ _id: ticketId, eventId, status: { $ne: "cancelled" } });

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    return res.status(200).json({ ticket });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};




//ADMIN - EVENT 

// List all events (Admin)
exports.getAllEvents = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      organizerId,
      search,
      sortBy = "createdAt",
      sortOrder = "desc"
    } = req.query;

    // Build filter object
    const filter = {};
    
    if (status) filter.status = status;
    if (organizerId && mongoose.Types.ObjectId.isValid(organizerId)) {
      filter.organizerId = organizerId;
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { "location.address.city": { $regex: search, $options: "i" } }
      ];
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === "desc" ? -1 : 1 };

    // Execute query with pagination
    const events = await Event.find(filter)
      .populate("organizerId", "organizationName slug contactInfo")
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count for pagination info
    const total = await Event.countDocuments(filter);
    const totalPages = Math.ceil(total / parseInt(limit));

    res.status(200).json({
      success: true,
      count: events.length,
      total,
      page: parseInt(page),
      totalPages,
      events
    });
  } catch (error) {
    console.error("Error fetching events:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch events",
      error: error.message
    });
  }
};


// Get event by ID (Admin)
exports.getEventById = async (req, res) => {
  try {
    const { eventId } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: "Invalid Event ID" });
    }

    const event = await Event.findById(eventId)
      .populate("organizerId", "organizationName slug contactInfo branding")
      .lean();

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    res.status(200).json({ success: true, event });
  } catch (error) {
    console.error("Error fetching event:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch event",
      error: error.message
    });
  }
};


// Update event (Admin)
//  Update event (Admin)
exports.updateEvent = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: "Invalid Event ID" });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const safeParse = (value) => {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    };

    const fields = [
      "title", "slug", "description", "shortDescription",
      "dates", "location", "categories", "tags",
      "ageRestrictions", "settings", "seo", "status", "organizer"
    ];

    fields.forEach(field => {
      if (req.body[field] !== undefined) {
        if (field === "categories") {
          // ✅ Convert categories to ObjectIds
          event.categories = parseArrayFromForm(req.body.categories).map(
            id => new mongoose.Types.ObjectId(id)
          );
        } else if (["dates", "location", "tags", "ageRestrictions", "settings", "seo", "organizer"].includes(field)) {
          event[field] = safeParse(req.body[field]);
        } else {
          event[field] = req.body[field];
        }
      }
    });

    //  Handle uploaded images
    if (req.files && req.files.length > 0) {
      event.images = req.files.map((file, i) => ({
        url: `/api/uploads/events/${file.filename}`,
        alt: file.originalname,
        isPrimary: i === 0
      }));
    }

    event.updatedAt = new Date();
    await event.save();

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      event
    });

  } catch (error) {
    console.error("Error updating event:", error);
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: Object.values(error.errors).map(err => err.message)
      });
    }
    res.status(500).json({ success: false, message: "Failed to update event", error: error.message });
  }
};





// Soft delete event (Admin)
exports.softDeleteEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: "Invalid Event ID" });
    }

    const event = await Event.findByIdAndUpdate(
      eventId,
      {
        status: "deleted",
        updatedAt: new Date()
      },
      { new: true }
    );

    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    res.status(200).json({ success: true, message: "Event soft deleted successfully", event });
  } catch (error) {
    console.error("Error soft deleting event:", error);
    res.status(500).json({ success: false, message: "Failed to soft delete event", error: error.message });
  }
};


// Get events by Organizer (Admin)
exports.getEventsByOrganizer = async (req, res) => {
  try {
    const { organizerId } = req.params;

    // ✅ Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(organizerId)) {
      return res.status(400).json({ success: false, message: "Invalid Organizer ID" });
    }

    // ✅ Fetch events for that organizer
    const events = await Event.find({ organizerId }).lean();

    if (!events || events.length === 0) {
      return res.status(404).json({ success: false, message: "No events found for this organizer" });
    }

    res.status(200).json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    console.error("Error fetching events by organizer:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch events by organizer",
      error: error.message
    });
  }
};
// Get all active public events
exports.getAllActiveEvents = async (req, res) => {
  try {
    const { page = 1, limit = 12, search, category, city, state, tag, sortBy } = req.query;

    const filters = {
      status: "active",
      "settings.visibility": "public",
      "dates.startDate": { $gte: new Date() }
    };

    if (search) {
      filters.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { "location.address.city": { $regex: search, $options: "i" } }
      ];
    }

    // Update category filter to work with ObjectIds
    if (category) {
      if (mongoose.Types.ObjectId.isValid(category)) {
        filters.categories = category;
      } else {
        // If category is a name instead of ID, find the category first
        const categoryDoc = await Category.findOne({ 
          name: { $regex: category, $options: "i" } 
        });
        if (categoryDoc) {
          filters.categories = categoryDoc._id;
        }
      }
    }
    
    if (city) filters["location.address.city"] = { $regex: city, $options: "i" };
    if (state) filters["location.address.state"] = { $regex: state, $options: "i" };
    if (tag) filters.tags = { $in: [new RegExp(tag, "i")] };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Sorting
    let sortOption = { "dates.startDate": 1 };
    if (sortBy === "popular") {
      sortOption = { "stats.views": -1, "stats.favorites": -1 };
    }

    const events = await Event.find(filters)
      .select("title images dates location organizer stats.availableTickets categories")
      .populate("categories", "name slug") // Add this line to populate categories
      .sort(sortOption)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Event.countDocuments(filters);

    // Enrich with ticket availability
    const enrichedEvents = await Promise.all(
      events.map(async (event) => {
        const ticketTypes = await TicketType.find({
          eventId: event._id,
          status: "active",
          "availability.salesStart": { $lte: new Date() },
          "availability.salesEnd": { $gte: new Date() }
        }).select("availability");

        const availableTickets = ticketTypes.reduce(
          (sum, t) => sum + (t.availability.availableQuantity || 0),
          0
        );

        return {
          ...event,
          availableTickets,
        };
      })
    );

    res.status(200).json({
      success: true,
      count: enrichedEvents.length,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      data: enrichedEvents
    });

  } catch (error) {
    console.error("Error fetching active events:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching events",
      error: error.message
    });
  }
};
// Get ticket types for an event
// exports.getTicketsForEvent = async (req, res) => {
//   try {
//     const { eventId } = req.params;
    
//     const event = await Event.findById(eventId);
//     if (!event) {
//       return res.status(404).json({ message: "Event not found" });
//     }

//     const tickets = await TicketType.find({ 
//       eventId, 
//       status: "active",
//       "availability.salesStart": { $lte: new Date() },
//       "availability.salesEnd": { $gte: new Date() }
//     }).select("-__v -createdAt -updatedAt");

//     res.status(200).json({
//       success: true,
//       event: {
//         title: event.title,
//         startDate: event.dates.startDate,
//         endDate: event.dates.endDate,
//         location: event.location
//       },
//       tickets
//     });
//   } catch (err) {
//     res.status(500).json({ 
//       message: "Server error", 
//       error: err.message 
//     });
//   }
// };

exports.createTicket = async (req, res) => {
  try {
    const {
      eventId,
      ticketTypeId,
      firstName,
      lastName,
      email,
      phone,
      t_shirt_size,
      emergency_contact,
      basePrice,
      fees,
      totalPrice,
      currency
    } = req.body;

    const userId = req.user._id;

    if (!eventId || !ticketTypeId || !firstName || !lastName || !email || !basePrice || !totalPrice) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const event = await Event.findById(eventId);
    const ticketType = await TicketType.findById(ticketTypeId);

    if (!event || !ticketType) {
      return res.status(400).json({ message: "Invalid event or ticket type" });
    }

    const serial = shortid.generate().toUpperCase();
    const ticketNumber = `${event.slug.toUpperCase()}-${serial}`;
    const qrCodeString = `QR_${ticketNumber}_${userId}`;
    const qrCodeDataUrl = await generateQRCode(qrCodeString);

    const customFields = {};
    if (t_shirt_size) customFields.t_shirt_size = t_shirt_size;
    if (emergency_contact) customFields.emergency_contact = emergency_contact;

    const ticket = await Ticket.create({
      eventId,
      ticketTypeId,
      userId,
      ticketNumber,
      qrCode: qrCodeDataUrl,
      barcode: Math.floor(100000000000 + Math.random() * 900000000000).toString(),
      pricing: {
        basePrice: Number(basePrice),
        fees: Number(fees) || 0,
        totalPrice: Number(totalPrice),
        currency: currency || "USD"
      },
      attendee: {
        firstName,
        lastName,
        email,
        phone,
        customFields
      },
      event: {
        title: event.title,
        date: event.dates?.startDate || new Date(),
        location: event.location?.address?.city || "TBD"
      },
      ticketType: {
        name: ticketType.name,
        description: ticketType.description
      },
      transfer: {
        transferable: ticketType.transferable || false
      }
    });

    return res.status(201).json({ message: "Ticket created", ticket });
  } catch (err) {
    console.error("Ticket creation error:", err);
    return res.status(500).json({ message: "Failed to create ticket", error: err.message });
  }
};

exports.createOrderWithTickets = async (req, res) => {
  try {
    const {
      eventId,
      tickets,
      subtotal,
      fees,
      taxes,
      discount,
      total,
      currency,
      billing,
      promocode
    } = req.body;

    const userId = req.user._id;
    const event = await Event.findById(eventId);
    if (!event) return res.status(400).json({ message: "Invalid event ID" });

    let orderTickets = [];
    let ticketIds = [];
    let serialCounter = 1;

    for (const item of tickets) {
      const { ticketTypeId, attendees } = item;
      const ticketType = await TicketType.findById(ticketTypeId);
      if (!ticketType) continue;

      for (const attendee of attendees) {
        const serial = shortid.generate().toUpperCase();
        const ticketNumber = `${event.slug.toUpperCase()}-${serial}-${serialCounter++}`;
        const qrCodeString = `QR_${ticketNumber}_${userId}`;
        const qrCodeDataUrl = await generateQRCode(qrCodeString);

        const ticket = await Ticket.create({
          eventId,
          ticketTypeId,
          userId,
          ticketNumber,
          qrCode: qrCodeDataUrl,
          barcode: Math.floor(100000000000 + Math.random() * 900000000000).toString(),
          pricing: {
            basePrice: ticketType.pricing.basePrice,
            fees: ticketType.pricing.fees?.serviceFee + ticketType.pricing.fees?.processingFee + ticketType.pricing.fees?.taxes || 0,
            totalPrice: ticketType.pricing.totalPrice,
            currency: currency || "USD"
          },
          attendee: {
            firstName: attendee.firstName,
            lastName: attendee.lastName,
            email: attendee.email,
            phone: attendee.phone,
            customFields: attendee.customFields || {}
          },
          event: {
            title: event.title,
            date: event.dates?.startDate || new Date(),
            location: event.location?.address?.city || "TBD"
          },
          ticketType: {
            name: ticketType.name,
            description: ticketType.description
          },
          transfer: {
            transferable: ticketType.transferable || false
          }
        });

        ticketIds.push(ticket._id);
        orderTickets.push(ticket);
      }
    }

    const orderNumber = `ORD-${event.slug.toUpperCase()}-${shortid.generate().toUpperCase()}`;

    const order = await Order.create({
      orderNumber,
      userId,
      eventId,
      organizerId: event.organizerId,
      items: tickets.map(t => ({
        ticketTypeId: t.ticketTypeId,
        ticketTypeName: orderTickets.find(ot => ot.ticketTypeId.toString() === t.ticketTypeId)?.ticketType?.name,
        quantity: t.attendees.length,
        unitPrice: ticketType.pricing.basePrice,
        totalPrice: ticketType.pricing.totalPrice * t.attendees.length,
        attendees: t.attendees
      })),
      pricing: {
        subtotal: subtotal,
        fees: fees,
        taxes: taxes,
        discount: discount,
        total: total,
        currency: currency || "USD"
      },
      billing,
      promocode,
      tickets: ticketIds,
      status: "confirmed",
      createdAt: new Date(),
      updatedAt: new Date()
    });

    return res.status(201).json({ message: "Order created", order, tickets: orderTickets });
  } catch (err) {
    console.error("Order creation error:", err);
    return res.status(500).json({ message: "Failed to create order", error: err.message });
  }
};

// Get All TicketTypes by Admin
exports.getAllTicketTypesByAdmin = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      category,
      eventId,
      organizerId,
      search
    } = req.query;

    const filter = {};
    
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (eventId) filter.eventId = eventId;

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    let eventFilter = {};
    if (organizerId) {
      eventFilter.organizerId = organizerId;
    }

    const events = await Event.find(eventFilter).select('_id');
    const eventIds = events.map(event => event._id);
    
    if (organizerId) {
      filter.eventId = { $in: eventIds };
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const totalItems = await TicketType.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / limitNum);

    const tickets = await TicketType.find(filter)
      .populate([
        { path: 'eventId', select: 'title organizerId dates.location' },
        { path: 'customFields', select: 'label type' }
      ])
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      data: {
        tickets,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalItems,
          hasNext: pageNum < totalPages,
          hasPrev: pageNum > 1
        }
      }
    });
  } catch (err) {
    console.error('Admin get all tickets error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: err.message
    });
  }
};

// Admin: Get ticket types by organizer 
exports.getTicketTypesOrganizerByAdmin = async (req, res) => {
  try {
    const { organizerId } = req.params;
    const { status, category, page = 1, limit = 10 } = req.query;

    if (!mongoose.Types.ObjectId.isValid(organizerId)) {
      return res.status(400).json({ success: false, message: 'Invalid organizer ID' });
    }

    const organizer = await Organizer.findById(organizerId);
    if (!organizer) {
      return res.status(404).json({ success: false, message: 'Organizer not found' });
    }

    const events = await Event.find({ organizerId }).select('_id');
    const eventIds = events.map(event => event._id);

    const filter = { eventId: { $in: eventIds } };
    if (status) filter.status = status;
    if (category) filter.category = category;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Get total count for pagination
    const totalItems = await TicketType.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / limitNum);

    const tickets = await TicketType.find(filter)
      .populate([
        { path: 'eventId', select: 'title slug dates.location' },
        { path: 'customFields', select: 'label type required' }
      ])
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      data: {
        organizer: {
          _id: organizer._id,
          name: organizer.name,
          email: organizer.email
        },
        tickets,
        pagination: {
          currentPage: pageNum,
          totalPages,
          totalItems,
          hasNext: pageNum < totalPages,
          hasPrev: pageNum > 1
        }
      }
    });
  } catch (err) {
    console.error('Admin get tickets by organizer error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: err.message
    });
  }
};


// Admin: Get ticket types by event
exports.getTicketTypesEventByAdmin = async (req, res) => {
  try {
    const { eventId } = req.params;
    const { status, category } = req.query;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ success: false, message: 'Invalid event ID' });
    }

    const event = await Event.findById(eventId)
      .populate('organizerId', 'name email');
    
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const filter = { eventId };
    if (status) filter.status = status;
    if (category) filter.category = category;

    const tickets = await TicketType.find(filter)
      .populate('customFields', 'label type options')
      .sort({ sortOrder: 1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: {
        event: {
          _id: event._id,
          title: event.title,
          slug: event.slug,
          organizer: event.organizerId
        },
        tickets,
        count: tickets.length
      }
    });
  } catch (err) {
    console.error('Admin get tickets by event error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error',
      error: err.message
    });
  }
};


// Admin: Update ticket type 
exports.updateTicketTypeByAdmin = async (req, res) => {
  try {
    const { ticketId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(ticketId)) {
      return res.status(400).json({ success: false, message: "Invalid ticketId" });
    }

    const ticket = await TicketType.findOne({ _id: ticketId });
    if (!ticket) {
      return res.status(404).json({ success: false, message: "Ticket type not found" });
    }

    const fieldsToUpdate = [
      "name", "description", "category",
      "pricing", "availability", "restrictions",
      "benefits", "customFields", "status", "sortOrder"
    ];

   
    fieldsToUpdate.forEach(field => {
      if (req.body[field] !== undefined) {
        const jsonFields = ["pricing", "availability", "restrictions", "benefits", "customFields"];
        const numberFields = ["sortOrder"];

        ticket[field] = jsonFields.includes(field)
          ? safeParse(req.body[field], ticket[field])
          : numberFields.includes(field)
            ? Number(req.body[field])
            : req.body[field];
      }
    });

    if (req.body.availability !== undefined) {
      const parsedAvailability = safeParse(req.body.availability, ticket.availability);
      if (parsedAvailability.totalQuantity !== undefined) {
        ticket.availability.availableQuantity = 
          parsedAvailability.totalQuantity - 
          (ticket.availability.soldQuantity || 0) - 
          (ticket.availability.reservedQuantity || 0);
      }
    }

    ticket.updatedAt = new Date();
    await ticket.save();

    const updatedTicket = await TicketType.findById(ticketId)
      .populate('eventId', 'title slug organizerId')
      .populate('customFields', 'label type required');

    return res.status(200).json({
      success: true,
      message: "Ticket type updated successfully",
      data: updatedTicket
    });

  } catch (err) {
    console.error("Admin Update Ticket Error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message
    });
  }
};
// Admin: Delete ticket type (soft delete)
exports.deleteTicketTypeByAdmin = async (req, res) => {
  try {
    const { ticketId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(ticketId)) {
      return res.status(400).json({ 
        success: false, 
        message: "Invalid ticket ID" 
      });
    }

    const ticket = await TicketType.findById(ticketId)
      .populate('eventId', 'title organizerId');
    
    if (!ticket) {
      return res.status(404).json({ 
        success: false, 
        message: "Ticket not found" 
      });
    }

    // Soft delete by setting status to "cancelled"
    ticket.status = "cancelled";
    ticket.updatedAt = new Date();
    await ticket.save();

    return res.status(200).json({
      success: true,
      message: "Ticket cancelled successfully",
      data: {
        ticketId: ticket._id,
        status: ticket.status,
        event: {
          _id: ticket.eventId._id,
          title: ticket.eventId.title
        }
      }
    });
  } catch (err) {
    console.error("Admin delete ticket error:", err);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
};


// Admin: Get single ticket type by ID
exports.getTicketTypeByIdByAdmin = async (req, res) => {
  try {
    const { ticketId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(ticketId)) {
      return res.status(400).json({ 
        success: false, 
        message: "Invalid ticket ID" 
      });
    }

    const ticket = await TicketType.findById(ticketId)
      .populate([
        { 
          path: 'eventId', 
          select: 'title slug description dates location organizerId',
          populate: {
            path: 'organizerId',
            select: 'name email phone companyName'
          }
        },
        { 
          path: 'customFields', 
          select: 'label type required options description' 
        }
      ]);

    if (!ticket) {
      return res.status(404).json({ 
        success: false, 
        message: "Ticket type not found" 
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        ticket: {
          ...ticket.toObject(),
          event: ticket.eventId,
          organizer: ticket.eventId?.organizerId
        }
      }
    });

  } catch (err) {
    console.error("Admin get ticket by ID error:", err);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message
    });
  }
};