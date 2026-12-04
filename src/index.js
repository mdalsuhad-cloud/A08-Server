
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

app.get("/", (req, res) => {
  res.send("TogetherWe API is running!");
});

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

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

startServer();
