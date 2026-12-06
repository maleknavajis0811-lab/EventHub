
import "dotenv/config";

import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

import { connectDB } from "./config/db.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import eventRoutes from "./routes/events.js";
import registrationRoutes from "./routes/registration.js";
import contactRoutes from "./routes/contactRoutes.js";
import passwordResetRoutes from "./routes/passwordResetRoutes.js";
import reviewRoutes from "./routes/reviews.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// =====================================
// UPLOAD DIRECTORY
// =====================================

const uploadDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// =====================================
// CORS MIDDLEWARE
// =====================================

app.use(
  cors({
   origin: [
  "http://localhost:5173",
  "https://eventhub-frontend-lboo.onrender.com"
],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

// =====================================
// BODY PARSER
// =====================================

app.use(express.json({ limit: "10mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "10mb"
  })
);

// =====================================
// STATIC FILES
// =====================================

app.use("/uploads", express.static(uploadDir));

// =====================================
// API ROUTES
// =====================================

app.use("/api/auth", authRoutes);

app.use("/api/events", eventRoutes);

app.use("/api/registrations", registrationRoutes);

app.use("/api/contact", contactRoutes);

app.use("/api/password", passwordResetRoutes);

app.use("/api/reviews", reviewRoutes);
// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Event Management API is running!"
  });
});

// =====================================
// HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend API is working!"
  });
});

// =====================================
// API 404 HANDLER
// =====================================

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
    path: req.originalUrl
  });
});

// =====================================
// GLOBAL ERROR HANDLER
// =====================================

app.use((err, req, res, next) => {
  console.error("Server Error:", err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
});

// =====================================
// START SERVER
// =====================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("MySQL Connected Successfully!");
      console.log("Event Management API Started!");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Images: http://localhost:${PORT}/uploads/`);
      console.log(`Contact API: http://localhost:${PORT}/api/contact`);
      console.log(`Health API: http://localhost:${PORT}/api/health`);
      console.log("--------------------------------");
    });

  } catch (error) {
    console.error("Server Startup Failed:", error);
    process.exit(1);
  }
};

startServer();

export default app;
