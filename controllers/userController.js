const User = require("../models/User");

// ✅ GET User Profile
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-auth.passwordHash -__v");

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.status(200).json({ profile: user });
  } catch (err) {
    console.error("Get Profile Error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};

// ✅ UPDATE User Profile
exports.updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found." });

    const {
      firstName, lastName, phone, dateOfBirth,
      street, city, state, zipCode, country,
      newsletter, eventReminders, promotionalEmails
    } = req.body;

    // Profile
    if (firstName) user.profile.firstName = firstName;
    if (lastName) user.profile.lastName = lastName;
    if (phone) user.profile.phone = phone;
    if (dateOfBirth) user.profile.dateOfBirth = new Date(dateOfBirth);

    if (req.file) {
      user.profile.avatar = req.file.path; // Adjust this if you use S3/Cloudinary
    }

    // Address
    user.address = {
      street: street || user.address.street,
      city: city || user.address.city,
      state: state || user.address.state,
      zipCode: zipCode || user.address.zipCode,
      country: country || user.address.country
    };

    // Preferences
    if (newsletter !== undefined) user.profile.preferences.newsletter = newsletter === "true" || newsletter === true;
    if (eventReminders !== undefined) user.profile.preferences.eventReminders = eventReminders === "true" || eventReminders === true;
    if (promotionalEmails !== undefined) user.profile.preferences.promotionalEmails = promotionalEmails === "true" || promotionalEmails === true;

    user.updatedAt = new Date();
    await user.save();

    return res.status(200).json({ message: "Profile updated successfully." });
  } catch (err) {
    console.error("Update user profile error:", err);
    return res.status(500).json({ message: "Server error." });
  }
};