//  FILE: middlewares/sessionLogger.js
const User = require("../models/User");

const sessionLogger = async (req, res, next) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, {
      "auth.lastActivity": new Date(),
      updatedAt: new Date(),
    });
  }
  next();
};

module.exports = sessionLogger;