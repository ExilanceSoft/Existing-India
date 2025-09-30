// middlewares/authenticate.js
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Organizer = require("../models/Organizer");

const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Token required" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) return res.status(401).json({ message: "Invalid user" });

    // Build minimal clean user object
    req.user = {
      _id: user._id,
      roles: user.roles,
      email: user.email,
      status: user.status,
    };

    // ⬇️ If user is organizer, attach organizerId too
    if (user.roles.includes("organizer")) {
      const organizer = await Organizer.findOne({ userId: user._id });
      if (organizer) {
        req.user.organizerId = organizer._id;
      }
    }

    next();
  } catch (err) {
    console.error("Auth error:", err);
    return res.status(401).json({ message: "Unauthorized token" });
  }
};

module.exports = authenticate;
