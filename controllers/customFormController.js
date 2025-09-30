// ==============================
// 📁 controllers/customFormController.js
// ==============================

const CustomForm = require("../models/CustomForm");
const Organizer = require("../models/Organizer");



  
exports.createForm = async (req, res) => {
  try {
    const {
      eventId,
      name,
      type,
      description,
      fields
    } = req.body;

    if (!eventId || !name || !type || !fields) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const newForm = new CustomForm({
      eventId,
      organizerId: req.user.organizerId,
      name,
      type,
      description,
      fields: JSON.parse(fields),  // 👈 parse string to array
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await newForm.save();
    return res.status(201).json({ message: "Form created", form: newForm });
  } catch (error) {
    return res.status(500).json({ message: "Internal server error", error: error.message });
  }
};


exports.updateForm = async (req, res) => {
  try {
    const { formId } = req.params;
    const userId = req.user._id;

    const organizer = await Organizer.findOne({ userId });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const form = await CustomForm.findOne({ _id: formId, organizerId: organizer._id });
    if (!form) return res.status(404).json({ message: "Form not found or not yours" });

    const fieldsToUpdate = ["name", "type", "description", "fields", "settings", "status"];

    fieldsToUpdate.forEach((key) => {
      if (req.body[key] !== undefined) {
        form[key] = ["fields", "settings"].includes(key)
          ? typeof req.body[key] === "string"
            ? JSON.parse(req.body[key])
            : req.body[key]
          : req.body[key];
      }
    });

    form.updatedAt = new Date();
    await form.save();
    return res.status(200).json({ message: "Form updated successfully", form });
  } catch (err) {
    return res.status(500).json({ message: "Internal server error", error: err.message });
  }
};

exports.deleteForm = async (req, res) => {
  try {
    const { formId } = req.params;
    const userId = req.user._id;
    const organizer = await Organizer.findOne({ userId });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const form = await CustomForm.findOne({ _id: formId, organizerId: organizer._id });
    if (!form) return res.status(404).json({ message: "Form not found" });

    await CustomForm.findByIdAndDelete(form._id); // ✅ proper delete

    return res.status(200).json({ message: "Form deleted successfully" });
  } catch (err) {
    return res.status(500).json({ message: "Internal server error", error: err.message });
  }
};

exports.getFormsByOrganizer = async (req, res) => {
  try {
    const userId = req.user._id;
    const organizer = await Organizer.findOne({ userId });
    if (!organizer) return res.status(403).json({ message: "Unauthorized" });

    const forms = await CustomForm.find({ organizerId: organizer._id })
      .populate('eventId', 'title') 
      .sort({ createdAt: -1 }); 
    
    return res.status(200).json({ count: forms.length, forms });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.getFormsForEventUser = async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = req.user._id;

    if (!eventId) {
      return res.status(400).json({ 
        success: false,
        message: "Event ID is required" 
      });
    }

    // Verify the event exists and is active (optional but recommended)
    const Event = require("../models/Event"); // Import your Event model
    const event = await Event.findOne({ 
      _id: eventId, 
      status: { $in: ["active", "awaiting"] } 
    });

    if (!event) {
      return res.status(404).json({ 
        success: false,
        message: "Event not found or not active" 
      });
    }

    // Get active forms for the event
    const forms = await CustomForm.find({ 
      eventId: eventId,
      status: "active"
    }).select(
      "_id name type description fields settings createdAt"
    ).sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: forms.length,
      forms: forms.map(form => ({
        ...form.toObject(),
        // Ensure fields is always an array
        fields: Array.isArray(form.fields) ? form.fields : []
      }))
    });

  } catch (err) {
    console.error("Error fetching forms for user:", err);
    return res.status(500).json({ 
      success: false,
      message: "Server error while fetching forms",
      error: err.message 
    });
  }
};
// 📌 Get custom forms by event ID
exports.getFormsByEventId = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!eventId) {
      return res.status(400).json({ message: "Event ID is required" });
    }

    const forms = await CustomForm.find({ eventId });

    return res.status(200).json({
      count: forms.length,
      forms
    });
  } catch (err) {
    return res.status(500).json({
      message: "Server error",
      error: err.message
    });
  }
};



// Get all custom forms (Admin)
exports.adminGetAllForms = async (req, res) => {
  try {
    const forms = await CustomForm.find()
      .select(
        "_id eventId organizerId name type description fields settings status createdAt updatedAt"
      ); // fetch only required fields

    return res.status(200).json({
      count: forms.length,
      forms,
    });
  } catch (err) {
    return res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
};


//  Get forms by organizerId (Admin)
exports.adminGetFormsByOrganizer = async (req, res) => {
  try {
    const { organizerId } = req.params;
    if (!organizerId) {
      return res.status(400).json({ message: "Organizer ID is required" });
    }

    const forms = await CustomForm.find({ organizerId }).populate("eventId");
    return res.status(200).json({ count: forms.length, forms });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

//  Get forms by eventId (Admin)
exports.adminGetFormsByEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!eventId) {
      return res.status(400).json({ message: "Event ID is required" });
    }

    const forms = await CustomForm.find({ eventId }).populate("organizerId");
    return res.status(200).json({ count: forms.length, forms });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

//  Get custom form by ID (Admin)
exports.adminGetFormById = async (req, res) => {
  try {
    const { formId } = req.params;

    const form = await CustomForm.findById(formId).populate("eventId").populate("organizerId");
    if (!form) return res.status(404).json({ message: "Form not found" });

    return res.status(200).json({ form });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

//  Update custom form by ID (Admin)
exports.adminUpdateForm = async (req, res) => {
  try {
    const { formId } = req.params;

    const form = await CustomForm.findById(formId);
    if (!form) return res.status(404).json({ message: "Form not found" });

    const fieldsToUpdate = ["name", "type", "description", "fields", "settings", "status"];

    fieldsToUpdate.forEach((key) => {
      if (req.body[key] !== undefined) {
        form[key] = ["fields", "settings"].includes(key)
          ? typeof req.body[key] === "string"
            ? JSON.parse(req.body[key])
            : req.body[key]
          : req.body[key];
      }
    });

    form.updatedAt = new Date();
    await form.save();
    return res.status(200).json({ message: "Form updated successfully", form });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

// Delete custom form by ID (Admin)
exports.adminDeleteForm = async (req, res) => {
  try {
    const { formId } = req.params;

    const form = await CustomForm.findById(formId);
    if (!form) return res.status(404).json({ message: "Form not found" });

    await CustomForm.findByIdAndDelete(formId);
    return res.status(200).json({ message: "Form deleted successfully" });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};