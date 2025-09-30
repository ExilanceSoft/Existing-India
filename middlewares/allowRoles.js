// middlewares/allowRoles.js
const Organizer = require("../models/Organizer");
const allowRoles = (...roles) => {
  return async (req, res, next) => {
    const user = req.user;
    if (!user || !user.roles || !roles.some(role => user.roles.includes(role))) {
      return res.status(403).json({ message: "Access denied. Role not allowed." });
    }
    // Only run organizer checks if the logged-in user is actually an organizer
    if (user.roles.includes("organizer")) {
      if (user.status !== "active") {
        return res.status(403).json({ message: "User account is not active" });
      }

      const organizer = await Organizer.findOne({ userId: user._id });
      if (!organizer || organizer.status !== "active") {
        return res.status(403).json({ message: "Organizer profile is not active" });
      }

      req.organizer = organizer;
    }

    // Admins and other roles will skip organizer checks
    next();
  };
};

module.exports = allowRoles;
