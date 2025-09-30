// controllers/adminController.js
const slugify = require("slugify");
const User = require("../models/User");
const asyncHandler = require("express-async-handler");
const mongoose = require("mongoose");
const Organizer = require("../models/Organizer");

// GET Authenticated Admin Profile
exports.getAdminProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    const admin = await User.findById(userId).select("-auth.passwordHash -__v");

    if (!admin || !admin.roles.includes("admin")) {
      return res.status(403).json({ message: "Access denied. Not an admin." });
    }

    return res.status(200).json({
      success: true,
      profile: {
        _id: admin._id,
        email: admin.email,
        roles: admin.roles,
        status: admin.status,
        createdAt: admin.createdAt,
        updatedAt: admin.updatedAt,
        profile: admin.profile,
        address: admin.address,
        auth: {
          provider: admin.auth?.provider,
          emailVerified: admin.auth?.emailVerified,
          lastLogin: admin.auth?.lastLogin
        }
      }
    });
  } catch (err) {
    console.error("Get Admin Profile Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

exports.updateAdminProfile = async (req, res) => {
  try {
    const userId = req.user._id;

    const admin = await User.findById(userId);
    if (!admin || !admin.roles.includes("admin")) {
      return res.status(403).json({ message: "Access denied. Not an admin." });
    }

    // ensure nested docs
    admin.profile = admin.profile || { preferences: {} };
    admin.profile.preferences = admin.profile.preferences || {};
    admin.address = admin.address || {};

    const {
      firstName,
      lastName,
      phone,
      dateOfBirth,
      street,
      city,
      state,
      zipCode,
      country,
      newsletter,
      eventReminders,
      promotionalEmails
    } = req.body;

    // ✅ Update profile fields
    if (firstName !== undefined) admin.profile.firstName = firstName;
    if (lastName !== undefined) admin.profile.lastName = lastName;
    if (phone !== undefined) admin.profile.phone = phone;
    if (dateOfBirth) admin.profile.dateOfBirth = new Date(dateOfBirth);

    // ✅ Update avatar if uploaded (using fields())
    const avatarFile = req?.files?.avatar?.[0];
    if (avatarFile) {
      admin.profile.avatar = `/uploads/avatars/${avatarFile.filename}`;
    }

    // ✅ Update address
    admin.address = {
      street: street ?? admin.address.street,
      city: city ?? admin.address.city,
      state: state ?? admin.address.state,
      zipCode: zipCode ?? admin.address.zipCode,
      country: country ?? admin.address.country
    };

    // ✅ Update preferences
    if (newsletter !== undefined) admin.profile.preferences.newsletter = newsletter === "true" || newsletter === true;
    if (eventReminders !== undefined) admin.profile.preferences.eventReminders = eventReminders === "true" || eventReminders === true;
    if (promotionalEmails !== undefined) admin.profile.preferences.promotionalEmails = promotionalEmails === "true" || promotionalEmails === true;

    admin.updatedAt = new Date();
    await admin.save();

    return res.status(200).json({
      success: true,
      message: "Admin profile updated successfully."
    });
  } catch (err) {
    console.error("Update Admin Profile Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// Get all users (approved and non-approved)
exports.getAllUsers = asyncHandler(async (req, res) => {
  try {
    const users = await User.find({ roles: "user" })
      .select("-auth.passwordHash")
      .lean();

    res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ success: false, message: "Failed to fetch users" });
  }
});

//  Get single user
exports.getSingleUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const user = await User.findById(userId).select("-auth.passwordHash");

  if (!user || !user.roles.includes("user")) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  res.status(200).json({ success: true, user });
});

//  Safe JSON parser
const safeParse = (value, fallback = {}) => {
  try {
    if (!value) return fallback;
    return typeof value === "string" ? JSON.parse(value) : value;
  } catch {
    return fallback;
  }
};

exports.updateUserDetailsByAdmin = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ success: false, message: "Invalid User ID" });
  }

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  // Handle avatar upload if included (fields-based upload)
  const avatarFile = req?.files?.avatar?.[0];
  if (avatarFile) {
    req.body.profile = req.body.profile || "{}";
    const profile = safeParse(req.body.profile, {});
    profile.avatar = `/uploads/avatars/${avatarFile.filename}`;
    req.body.profile = JSON.stringify(profile);
  }

  const profile = safeParse(req.body.profile, {});
  const auth = safeParse(req.body.auth, {});
  const address = safeParse(req.body.address, {});

  // Ensure defaults
  profile.preferences = {
    newsletter: !!profile?.preferences?.newsletter,
    eventReminders: !!profile?.preferences?.eventReminders,
    promotionalEmails: !!profile?.preferences?.promotionalEmails
  };

  if (req.body.email) user.email = req.body.email;
  if (req.body.status) user.status = req.body.status;
  if (req.body.roles) {
    user.roles = Array.isArray(req.body.roles) ? req.body.roles : [req.body.roles];
  }

  user.profile = user.profile || { preferences: {} };
  user.auth = user.auth || {};
  user.address = user.address || {};
  user.profile.preferences = user.profile.preferences || {
    newsletter: false,
    eventReminders: false,
    promotionalEmails: false
  };

  user.profile = {
    ...user.profile,
    ...profile,
    preferences: {
      ...user.profile.preferences,
      ...profile.preferences
    }
  };

  user.auth = { ...user.auth, ...auth };
  user.address = { ...user.address, ...address };

  user.updatedAt = new Date();

  try {
    await user.save();

    const userResponse = user.toObject();
    if (userResponse.auth) delete userResponse.auth.passwordHash;

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      user: userResponse
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: error.errors
      });
    }
    throw error;
  }
});

// ✅ Soft delete user
exports.deleteUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const user = await User.findByIdAndUpdate(
    userId,
    { status: "deleted", updatedAt: new Date() },
    { new: true }
  ).select("-auth.passwordHash");

  if (!user || !user.roles.includes("user")) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  res.status(200).json({
    success: true,
    message: "User marked as deleted",
    user: { id: user._id, email: user.email, status: user.status }
  });
});

// ✅ Update user status
exports.updateUserStatus = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { status } = req.body;

  const validStatuses = ["active", "suspended", "deleted"];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: "Invalid status" });
  }

  const user = await User.findById(userId);
  if (!user || !user.roles.includes("user")) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  user.status = status;
  user.updatedAt = new Date();
  await user.save();

  res.status(200).json({
    success: true,
    message: `User status updated to '${status}'`,
    user: {
      id: user._id,
      email: user.email,
      status: user.status
    }
  });
});

// ✅ Update user approval/rejection
exports.updateUserApprovalStatus = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { isApproved } = req.body;

  const user = await User.findById(userId);
  if (!user || !user.roles.includes("user")) {
    return res.status(404).json({ success: false, message: "User not found" });
  }

  user.auth = user.auth || {};
  user.auth.emailVerified = isApproved === "true" || isApproved === true;
  user.status = user.auth.emailVerified ? "active" : "pending";
  await user.save();

  res.status(200).json({
    success: true,
    message: `User approval status updated to ${user.auth.emailVerified}`,
    user: {
      id: user._id,
      email: user.email,
      emailVerified: user.auth.emailVerified,
      status: user.status
    }
  });
});

// ✅ Get all organizers (Admin) — supports optional userId and organizerId filter
exports.getAllOrganizers = asyncHandler(async (req, res) => {
  try {
    const { userId, organizerId } = req.query;

    // Build base match: only users who are organizers
    const userMatch = { roles: "organizer" };

    // Optional: filter by userId
    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(400).json({ success: false, message: "Invalid userId" });
      }
      userMatch._id = new mongoose.Types.ObjectId(userId);
    }

    const pipeline = [
      { $match: userMatch },

      {
        $lookup: {
          from: "organizers",
          localField: "_id",
          foreignField: "userId",
          as: "organizerDetails"
        }
      },
      { $unwind: { path: "$organizerDetails", preserveNullAndEmptyArrays: false } }
    ];

    // Optional: filter by organizerId (AFTER lookup)
    if (organizerId) {
      if (!mongoose.Types.ObjectId.isValid(organizerId)) {
        return res.status(400).json({ success: false, message: "Invalid organizerId" });
      }
      pipeline.push({
        $match: { "organizerDetails._id": new mongoose.Types.ObjectId(organizerId) }
      });
    }

    pipeline.push(
      {
        $project: {
          // IDs
          userId: "$_id",
          organizerId: "$organizerDetails._id",

          // User basics
          email: 1,
          roles: 1,
          userStatus: "$status",
          userCreatedAt: "$createdAt",
          userUpdatedAt: "$updatedAt",

          // User profile
          "profile.firstName": 1,
          "profile.lastName": 1,
          "profile.phone": 1,
          "profile.avatar": 1,
          "profile.dateOfBirth": 1,
          "profile.preferences": 1,

          // Organizer block
          organizationName: "$organizerDetails.organizationName",
          slug: "$organizerDetails.slug",
          description: "$organizerDetails.description",
          contactInfo: "$organizerDetails.contactInfo",
          organizerAddress: "$organizerDetails.address",
          branding: "$organizerDetails.branding",
          verification: "$organizerDetails.verification",
          bankingInfo: "$organizerDetails.bankingInfo",
          settings: "$organizerDetails.settings",
          stats: "$organizerDetails.stats",
          organizerStatus: "$organizerDetails.status",
          organizerCreatedAt: "$organizerDetails.createdAt",
          organizerUpdatedAt: "$organizerDetails.updatedAt"
        }
      },
      { $sort: { organizerCreatedAt: -1, userCreatedAt: -1 } }
    );

    const organizers = await User.aggregate(pipeline);

    return res.status(200).json({ success: true, count: organizers.length, organizers });
  } catch (error) {
    console.error("Error fetching organizers:", error);
    return res.status(500).json({ success: false, message: "Failed to fetch organizers" });
  }
});


// ✅ Approve or Reject Organizer (Admin)
exports.approveRejectOrganizer = asyncHandler(async (req, res) => {
  const { organizerId } = req.params;
  let { isApproved } = req.body;

  if (isApproved === "true") isApproved = true;
  if (isApproved === "false") isApproved = false;

  if (typeof isApproved !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "isApproved must be a boolean"
    });
  }

  const organizer = await Organizer.findById(organizerId);
  if (!organizer) {
    return res.status(404).json({
      success: false,
      message: "Organizer not found"
    });
  }

  const user = await User.findById(organizer.userId);
  if (!user || !user.roles.includes("organizer")) {
    return res.status(404).json({
      success: false,
      message: "Associated user is not a valid organizer"
    });
  }

  if (isApproved) {
    organizer.verification.status = "verified";
    organizer.status = "active";
    organizer.verification.verifiedAt = new Date();
    user.status = "active";
  } else {
    organizer.verification.status = "rejected";
    organizer.status = "suspended";
    organizer.verification.verifiedAt = undefined;
    user.status = "pending";
  }

  organizer.updatedAt = new Date();
  user.updatedAt = new Date();

  await Promise.all([organizer.save(), user.save()]);

  return res.status(200).json({
    success: true,
    message: `Organizer has been ${isApproved ? "approved" : "rejected"}.`,
    organizer
  });
});

// ✅ Toggle organizer status (active <-> pending)
exports.toggleOrganizerStatus = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: "Invalid MongoDB ObjectId" });
  }

  const user = await User.findById(userId);
  if (!user || !user.roles.includes("organizer")) {
    return res.status(404).json({ message: "Organizer user not found" });
  }

  const organizer = await Organizer.findOne({ userId: user._id });
  if (!organizer) {
    return res.status(404).json({ message: "Organizer details not found" });
  }

  const newStatus = user.status === "active" ? "pending" : "active";

  const [updatedUser, updatedOrganizer] = await Promise.all([
    User.findByIdAndUpdate(userId, { status: newStatus, updatedAt: new Date() }, { new: true }),
    Organizer.findByIdAndUpdate(organizer._id, { status: newStatus, updatedAt: new Date() }, { new: true })
  ]);

  res.status(200).json({
    success: true,
    message: `Organizer status updated to ${newStatus}`,
    user: updatedUser,
    organizer: updatedOrganizer
  });
});

// ✅ Soft Delete Organizer + User
exports.softDeleteOrganizer = asyncHandler(async (req, res) => {
  const { organizerId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(organizerId)) {
    return res.status(400).json({ success: false, message: "Invalid Organizer ID" });
  }

  const organizer = await Organizer.findById(organizerId);
  if (!organizer) {
    return res.status(404).json({ success: false, message: "Organizer not found" });
  }

  if (organizer.status === "deleted") {
    return res.status(400).json({ success: false, message: "Organizer already deleted" });
  }

  const user = await User.findById(organizer.userId);
  if (!user) {
    return res.status(404).json({ success: false, message: "Associated user not found" });
  }

  if (!user.roles.includes("organizer")) {
    return res.status(400).json({ success: false, message: "User is not registered as an organizer" });
  }

  organizer.status = "deleted";
  organizer.updatedAt = new Date();

  user.status = "deleted";
  user.updatedAt = new Date();

  await Promise.all([organizer.save(), user.save()]);

  return res.status(200).json({
    success: true,
    message: "Organizer and associated user have been soft-deleted",
    organizerId: organizer._id,
    userId: user._id
  });
});

// ✅ Get organizer by id
exports.getOrganizerById = asyncHandler(async (req, res) => {
  const { organizerId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(organizerId)) {
    return res.status(400).json({ success: false, message: "Invalid organizer ID" });
  }

  const organizer = await Organizer.findById(organizerId).lean();

  if (!organizer) {
    return res.status(404).json({ success: false, message: "Organizer not found" });
  }

  return res.status(200).json({
    success: true,
    organizer
  });
});

// ✅ Admin updates organizer details
//organizer details updated by admin
exports.updateOrganizerByAdmin = asyncHandler(async (req, res) => {
  const { organizerId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(organizerId)) {
    return res.status(400).json({ success: false, message: "Invalid organizer ID" });
  }

  const organizer = await Organizer.findById(organizerId);
  if (!organizer) {
    return res.status(404).json({ success: false, message: "Organizer not found" });
  }

  console.log("📁 All uploaded files:", req.files);
  console.log("📁 Request body:", req.body);

  const {
    organizationName, description,
    contactEmail, contactPhone, website,
    facebook, twitter, instagram,
    street, city, state, pincode, country,
    primaryColor, secondaryColor,
    verificationStatus,
    accountHolderName, accountNumber, routingNumber, paymentProcessorId,
    autoApproveRefunds, defaultRefundPolicy, timezone,
    status
  } = req.body;

  let logo, banner, avatar;
  let documents = organizer.verification?.documents || [];

  if (req.files) {
    console.log("🔍 Processing files:");
    
    // Handle logo
    if (req.files.logo && req.files.logo[0]) {
      // Use the correct path for events subdirectory
      logo = `/uploads/${req.files.logo[0].filename}`;
      console.log(`Logo path: ${logo}`);
    }
    
    // Handle banner
    if (req.files.banner && req.files.banner[0]) {
      banner = `/uploads/${req.files.banner[0].filename}`;
      console.log(` Banner path: ${banner}`);
    }
    
    // Handle avatar
    if (req.files.avatar && req.files.avatar[0]) {
      avatar = `/uploads/${req.files.avatar[0].filename}`;
      console.log(` Avatar path: ${avatar}`);
    }
  
    // Handle documents - Save to kyc subfolder with only timestamp
    if (req.files.documents && Array.isArray(req.files.documents)) {
      req.files.documents.forEach(file => {
        // Extract timestamp from filename (remove "documents-" prefix)
        const timestamp = file.filename.replace('documents-', '');
        
        documents.push({
          type: 'kyc',
          url: `/uploads/kyc/${timestamp}`, // Save with only timestamp
          uploadedAt: new Date(),
          originalName: file.originalname
        });
        console.log(` Document path: /uploads/kyc/${timestamp}`);
      });
    }
  }

  // Update data object with correct file paths
  const updates = {
    organizationName: organizationName || organizer.organizationName,
    slug: organizationName ? slugify(organizationName, { lower: true }) : organizer.slug,
    description: description || organizer.description,
    contactInfo: {
      email: contactEmail || organizer.contactInfo?.email,
      phone: contactPhone || organizer.contactInfo?.phone,
      website: website || organizer.contactInfo?.website,
      socialMedia: {
        facebook: facebook || organizer.contactInfo?.socialMedia?.facebook,
        twitter: twitter || organizer.contactInfo?.socialMedia?.twitter,
        instagram: instagram || organizer.contactInfo?.socialMedia?.instagram
      }
    },
    address: {
      street: street || organizer.address?.street,
      city: city || organizer.address?.city,
      state: state || organizer.address?.state,
      zipCode: pincode || organizer.address?.zipCode,
      country: country || organizer.address?.country
    },
    branding: {
      logo: logo || organizer.branding?.logo, // This will use the correct path
      banner: banner || organizer.branding?.banner, // This will use the correct path
      primaryColor: primaryColor || organizer.branding?.primaryColor,
      secondaryColor: secondaryColor || organizer.branding?.secondaryColor
    },
    verification: {
      status: verificationStatus || organizer.verification?.status,
      documents: documents,
      verifiedAt: verificationStatus === "verified" ? new Date() : organizer.verification?.verifiedAt
    },
    bankingInfo: {
      accountHolderName: accountHolderName || organizer.bankingInfo?.accountHolderName,
      accountNumber: accountNumber || organizer.bankingInfo?.accountNumber,
      routingNumber: routingNumber || organizer.bankingInfo?.routingNumber,
      paymentProcessorId: paymentProcessorId || organizer.bankingInfo?.paymentProcessorId
    },
    settings: {
      autoApproveRefunds: autoApproveRefunds !== undefined
        ? (autoApproveRefunds === "true" || autoApproveRefunds === true)
        : organizer.settings?.autoApproveRefunds,
      defaultRefundPolicy: defaultRefundPolicy || organizer.settings?.defaultRefundPolicy,
      timezone: timezone || organizer.settings?.timezone
    },
    status: status || organizer.status,
    updatedAt: new Date()
  };

  console.log(" Final updates object:", updates);

  try {
    const updatedOrganizer = await Organizer.findByIdAndUpdate(
      organizerId,
      updates,
      { new: true, runValidators: true }
    );

    // Update user avatar if provided
    if (avatar) {
      await User.findByIdAndUpdate(organizer.userId, {
        avatar: avatar,
        updatedAt: new Date()
      });
      console.log(` User avatar updated: ${avatar}`);
    }

    console.log(" Organizer updated successfully");
    res.status(200).json({
      success: true,
      message: "Organizer updated successfully",
      data: updatedOrganizer
    });

  } catch (error) {
    console.error(" Database update error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update organizer",
      error: error.message
    });
  }
});



// ✅ Update Organizer Full Profile Details (Admin side)
exports.updateOrganizerFullProfileByAdmin = asyncHandler(async (req, res) => {
  const { organizerId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(organizerId)) {
    return res.status(400).json({ message: "Invalid organizer ID" });
  }

  const organizer = await Organizer.findById(organizerId);
  if (!organizer) {
    return res.status(404).json({ message: "Organizer not found" });
  }

  const user = await User.findById(organizer.userId);
  if (!user || !user.roles.includes("organizer")) {
    return res.status(404).json({ message: "Associated user not found or not an organizer" });
  }

  const {
    firstName, lastName, phone, dateOfBirth, email,
    organizationName, description,
    contactEmail, contactPhone, website,
    facebook, twitter, instagram,
    street, city, state, zipCode, country,
    primaryColor, secondaryColor,
    accountHolderName, accountNumber, routingNumber, paymentProcessorId,
    autoApproveRefunds, defaultRefundPolicy, timezone,
    status
  } = req.body;

  // ✅ Update User data
  user.profile = user.profile || {};
  if (firstName !== undefined) user.profile.firstName = firstName;
  if (lastName !== undefined) user.profile.lastName = lastName;
  if (phone !== undefined) user.profile.phone = phone;
  if (dateOfBirth) user.profile.dateOfBirth = new Date(dateOfBirth);
  if (email) user.email = email;

  // ✅ Avatar upload
  const avatarFile = req?.files?.avatar?.[0];
  if (avatarFile) {
    user.profile.avatar = `/uploads/avatars/${avatarFile.filename}`;
  }

  user.address = {
    street: street || user.address?.street,
    city: city || user.address?.city,
    state: state || user.address?.state,
    zipCode: zipCode || user.address?.zipCode,
    country: country || user.address?.country
  };

  user.updatedAt = new Date();

  // ✅ Update Organizer data
  const logo = req?.files?.logo?.[0]?.filename
    ? `/uploads/organizers/${req.files.logo[0].filename}`
    : organizer.branding?.logo;
  const banner = req?.files?.banner?.[0]?.filename
    ? `/uploads/organizers/${req.files.banner[0].filename}`
    : organizer.branding?.banner;

  organizer.organizationName = organizationName || organizer.organizationName;
  organizer.slug = organizationName ? slugify(organizationName, { lower: true }) : organizer.slug;
  organizer.description = description || organizer.description;

  organizer.contactInfo = {
    email: contactEmail || organizer.contactInfo?.email,
    phone: contactPhone || organizer.contactInfo?.phone,
    website: website || organizer.contactInfo?.website,
    socialMedia: {
      facebook: facebook || organizer.contactInfo?.socialMedia?.facebook,
      twitter: twitter || organizer.contactInfo?.socialMedia?.twitter,
      instagram: instagram || organizer.contactInfo?.socialMedia?.instagram
    }
  };

  organizer.address = {
    street: street || organizer.address?.street,
    city: city || organizer.address?.city,
    state: state || organizer.address?.state,
    zipCode: zipCode || organizer.address?.zipCode,
    country: country || organizer.address?.country
  };

  organizer.branding = {
    logo,
    banner,
    primaryColor: primaryColor || organizer.branding?.primaryColor,
    secondaryColor: secondaryColor || organizer.branding?.secondaryColor
  };

  organizer.bankingInfo = {
    accountHolderName: accountHolderName || organizer.bankingInfo?.accountHolderName,
    accountNumber: accountNumber || organizer.bankingInfo?.accountNumber,
    routingNumber: routingNumber || organizer.bankingInfo?.routingNumber,
    paymentProcessorId: paymentProcessorId || organizer.bankingInfo?.paymentProcessorId
  };

  organizer.settings = {
    autoApproveRefunds:
      autoApproveRefunds !== undefined
        ? (autoApproveRefunds === "true" || autoApproveRefunds === true)
        : organizer.settings?.autoApproveRefunds,
    defaultRefundPolicy: defaultRefundPolicy || organizer.settings?.defaultRefundPolicy,
    timezone: timezone || organizer.settings?.timezone
  };

  if (status) {
    organizer.status = status;
    user.status = status;
  }

  organizer.updatedAt = new Date();

  // ✅ Save both
  await Promise.all([user.save(), organizer.save()]);

  return res.status(200).json({
    success: true,
    message: "Organizer profile updated successfully",
    user,
    organizer
  });
});



// Admin upload KYC for organizers
exports.adminUploadKYC = async (req, res) => {
  try {
    const { organizerId } = req.params;
    const files = req.files;

    // Check if user is admin
    if (!req.user.roles.includes('admin')) {
      return res.status(403).json({ message: "Access denied. Admin rights required." });
    }

    if (!files || files.length === 0) {
      return res.status(400).json({ message: "No KYC documents uploaded." });
    }

    const organizer = await Organizer.findById(organizerId);
    if (!organizer) {
      return res.status(404).json({ message: "Organizer not found." });
    }

    const documents = files.map(file => {
      // Remove "documents-" prefix from filename
      const originalFilename = file.filename;
      let cleanFilename = originalFilename;
      
      // Check if filename starts with "documents-" and remove it
      if (originalFilename.startsWith('documents-')) {
        cleanFilename = originalFilename.replace('documents-', '');
      }
      
      return {
        type: "kyc",
        url: `/uploads/kyc/${cleanFilename}`,
        uploadedBy: 'admin',
        uploadedAt: new Date()
      };
    });

    organizer.verification.documents.push(...documents);
    organizer.updatedAt = new Date();

    await organizer.save();

    return res.status(200).json({ 
      message: "KYC uploaded successfully by admin.", 
      documents 
    });
  } catch (err) {
    console.error("Admin KYC upload error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};
