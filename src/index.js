
import "dotenv/config";
import express from "express";
import cors from "cors";

import { connectDB } from "../config/db.js";
import eventsRoutes from "./events.js";
import joinedRoutes from "./joined.js";

const app = express();

const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      process.env.CLIENT_URL,
    ].filter(Boolean),
    credentials: true,
  })
);

app.use(express.json());

// Database connection
let dbPromise;

app.use(async (req, res, next) => {
  try {
    if (!dbPromise) {
      dbPromise = connectDB().catch((error) => {
        dbPromise = null;
        throw error;
      });
    }

    await dbPromise;
    next();
  } catch (error) {
    console.error("Database connection failed:", error);
    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Home route
app.get("/", (req, res) => {
  res.send("TogetherWe API is running!");
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is healthy",
  });
});

// Events routes
app.use("/api/events", eventsRoutes);

// Joined events routes
app.use("/api/joined", joinedRoutes);

// Frontend compatibility route
app.use("/api/my-events", joinedRoutes);

// Local development only
if (process.env.NODE_ENV !== "production") {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

// Vercel export
export default app;
