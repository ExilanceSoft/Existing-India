const cron = require("node-cron");
const axios = require("axios");
require("dotenv").config();

cron.schedule("*/5 * * * *", async () => {
  try {
    console.log("[CRON] Checking for event status updates");
    await axios.post(`${process.env.SERVER_BASE_URL}/api/events/admin/status/auto-update`, {}, {
      headers: {
        Authorization: `Bearer ${process.env.CRON_API_KEY}`
      }
    });
  } catch (err) {
    console.error("[CRON] Failed:", err.message);
  }
});
