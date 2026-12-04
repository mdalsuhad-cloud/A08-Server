
import express from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";
import verifyToken from "../middleware/verify-token.js";

const router = express.Router();

// Join an event
router.post("/:id/join", verifyToken, async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid event ID.",
      });
    }

    const db = getDB();

    const event = await db.collection("events").findOne({
      _id: new ObjectId(req.params.id),
      eventDate: { $gt: new Date() },
    });

    if (!event) {
      return res.status(404).json({
        message: "Upcoming event not found.",
      });
    }

    const record = {
      eventId: event._id.toString(),
      title: event.title,
      thumbnail: event.thumbnail,
      location: event.location,
      eventDate: event.eventDate,
      userEmail: req.user.email,
      userName: req.user.name || req.user.email,
      joinedAt: new Date(),
    };

    try {
      await db.collection("joinedEvents").insertOne(record);
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message: "You have already joined this event.",
        });
      }

      throw error;
    }

    res.status(201).json({
      message: "Successfully joined the event.",
    });
  } catch (error) {
    console.error("Join event error:", error);

    res.status(500).json({
      message: "Could not join event.",
    });
  }
});

// Get joined events
router.get("/", verifyToken, async (req, res) => {
  try {
    const items = await getDB()
      .collection("joinedEvents")
      .find({
        userEmail: req.user.email,
      })
      .sort({ eventDate: 1 })
      .toArray();

    res.json(items);
  } catch (error) {
    console.error("Load joined events error:", error);

    res.status(500).json({
      message: "Could not load joined events.",
    });
  }
});

// Leave an event
router.delete("/:id/leave", verifyToken, async (req, res) => {
  try {
    const result = await getDB()
      .collection("joinedEvents")
      .deleteOne({
        eventId: req.params.id,
        userEmail: req.user.email,
      });

    if (!result.deletedCount) {
      return res.status(404).json({
        message: "Joined event not found.",
      });
    }

    res.json({
      message: "Successfully left the event.",
    });
  } catch (error) {
    console.error("Leave event error:", error);

    res.status(500).json({
      message: "Could not leave event.",
    });
  }
});

export default router;
