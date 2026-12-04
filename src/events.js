
import express from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../config/db.js";
import verifyToken from "../middleware/verify-token.js";

const router = express.Router();

const TYPES = [
  "Cleanup",
  "Plantation",
  "Donation",
  "Food Distribution",
  "Education",
  "Healthcare",
  "Other",
];

// Validate event data
function validEvent(body = {}) {
  if (
    typeof body.title !== "string" ||
    typeof body.description !== "string" ||
    typeof body.location !== "string" ||
    typeof body.thumbnail !== "string"
  ) {
    return false;
  }

  const title = body.title.trim();
  const description = body.description.trim();
  const location = body.location.trim();
  const thumbnail = body.thumbnail.trim();
  const eventDate = new Date(body.eventDate);

  return (
    title.length >= 5 &&
    description.length >= 20 &&
    location.length > 0 &&
    TYPES.includes(body.eventType) &&
    /^https?:\/\//i.test(thumbnail) &&
    Number.isFinite(eventDate.getTime()) &&
    eventDate > new Date()
  );
}

// Get all upcoming events
router.get("/", async (req, res) => {
  try {
    const events = await getDB()
      .collection("events")
      .find({
        eventDate: { $gt: new Date() },
      })
      .sort({ eventDate: 1 })
      .toArray();

    res.json(events);
  } catch (error) {
    console.error("Load events error:", error);

    res.status(500).json({
      message: "Could not load events.",
    });
  }
});

// Get recent upcoming events
router.get("/recent", async (req, res) => {
  try {
    const events = await getDB()
      .collection("events")
      .find({
        eventDate: { $gt: new Date() },
      })
      .sort({ eventDate: 1 })
      .limit(6)
      .toArray();

    res.json(events);
  } catch (error) {
    console.error("Recent events error:", error);

    res.status(500).json({
      message: "Could not load recent events.",
    });
  }
});

// Get events created by the logged-in user
router.get("/mine", verifyToken, async (req, res) => {
  try {
    const userEmail = req.user.email;

    const events = await getDB()
      .collection("events")
      .find({
        creatorEmail: userEmail,
      })
      .sort({
        createdAt: -1,
      })
      .toArray();

    res.status(200).json(events);
  } catch (error) {
    console.error("My events error:", error);

    res.status(500).json({
      message: "Could not load your events.",
    });
  }
});

// Get single event
router.get("/:id", async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid event ID.",
      });
    }

    const event = await getDB()
      .collection("events")
      .findOne({
        _id: new ObjectId(req.params.id),
      });

    if (!event) {
      return res.status(404).json({
        message: "Event not found.",
      });
    }

    res.status(200).json(event);
  } catch (error) {
    console.error("Single event error:", error);

    res.status(500).json({
      message: "Could not load event.",
    });
  }
});

// Create event
router.post("/", verifyToken, async (req, res) => {
  try {
    if (!validEvent(req.body)) {
      return res.status(400).json({
        message: "Please provide valid details and a future event date.",
      });
    }

    const event = {
      title: req.body.title.trim(),
      description: req.body.description.trim(),
      eventType: req.body.eventType,
      thumbnail: req.body.thumbnail.trim(),
      location: req.body.location.trim(),
      eventDate: new Date(req.body.eventDate),

      // Owner information
      creatorEmail: req.user.email,
      creatorName: req.user.name || req.user.email,

      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await getDB()
      .collection("events")
      .insertOne(event);

    res.status(201).json({
      ...event,
      _id: result.insertedId,
    });
  } catch (error) {
    console.error("Create event error:", error);

    res.status(500).json({
      message: "Could not create event.",
    });
  }
});

// Update event - only the owner can update
router.put("/:id", verifyToken, async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid event ID.",
      });
    }

    if (!validEvent(req.body)) {
      return res.status(400).json({
        message: "Please provide valid details and a future event date.",
      });
    }

    const updated = await getDB()
      .collection("events")
      .findOneAndUpdate(
        {
          _id: new ObjectId(req.params.id),
          creatorEmail: req.user.email,
        },
        {
          $set: {
            title: req.body.title.trim(),
            description: req.body.description.trim(),
            eventType: req.body.eventType,
            thumbnail: req.body.thumbnail.trim(),
            location: req.body.location.trim(),
            eventDate: new Date(req.body.eventDate),
            updatedAt: new Date(),
          },
        },
        {
          returnDocument: "after",
        }
      );

    if (!updated) {
      return res.status(404).json({
        message: "Event not found or you are not its owner.",
      });
    }

    res.status(200).json(updated);
  } catch (error) {
    console.error("Update event error:", error);

    res.status(500).json({
      message: "Could not update event.",
    });
  }
});

// Delete event - only the owner can delete
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid event ID.",
      });
    }

    const eventId = req.params.id;

    const result = await getDB()
      .collection("events")
      .deleteOne({
        _id: new ObjectId(eventId),
        creatorEmail: req.user.email,
      });

    if (!result.deletedCount) {
      return res.status(404).json({
        message: "Event not found or you are not its owner.",
      });
    }

    // Remove joined records of the deleted event
    await getDB()
      .collection("joinedEvents")
      .deleteMany({
        eventId: eventId,
      });

    res.status(200).json({
      message: "Event deleted successfully.",
    });
  } catch (error) {
    console.error("Delete event error:", error);

    res.status(500).json({
      message: "Could not delete event.",
    });
  }
});

export default router;
