const express = require("express");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const swaggerUi = require("swagger-ui-express");
// Remove this line: const swaggerDocument = require("./swagger/swagger.json");
const swaggerSpec = require("./config/swagger"); // Add this line
require("./cron/statusCron");
dotenv.config();
connectDB();
const app = express();
app.use(cors({
    origin: [
      'http://localhost:5002',
      'http://localhost:3001',
      'http://localhost:3000',
      'http://127.0.0.1:5500',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposedHeaders: ['Authorization']
  }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/uploads", express.static(path.join(__dirname, "uploads")));
// Serve static files from uploads folder
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
// Swagger API docs route - use the dynamically generated spec
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// Your routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/organizer", require("./routes/organizerRoutes"));
app.use("/api/categories", require("./routes/categoryRoutes"));
app.use("/api/events", require("./routes/eventRoutes"));
app.use("/api/forms", require("./routes/customFormRoutes"));
app.use("/api/orders", require("./routes/order.routes"));
app.use("/api/promo-codes" ,require("./routes/promoCode.routes"));
// app.use("/api/promocodes", require("./routes/promocodeRoutes"));
app.use("/api/analytics", require("./routes/analyticsRoutes"));
app.use("/api/purchase", require("./routes/purchaseRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/user", require("./routes/userRoutes"));
app.use("/api/user", require("./routes/userTicketRoutes"));
app.use("/api/ticket-types",require("./routes/ticketType.routes"));
app.use("/api/review", require("./routes/review.Routes"));
const PORT = process.env.PORT || 3005;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));