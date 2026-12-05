
import express from "express";
import pool from "../config/db.js";
import { protect, adminOnly } from "../middleware/auth.js";

import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";

const router = express.Router();

// Correct backend/uploads path
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.resolve(__dirname, "../uploads");

fs.mkdirSync(uploadDir, { recursive: true });

// Allowed image types
const mimeTypes = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif"
};

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const extension = mimeTypes[file.mimetype];

    if (!extension) {
      return cb(new Error("Invalid image format"));
    }

    cb(
      null,
      `event-${Date.now()}-${randomUUID()}${extension}`
    );
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (!mimeTypes[file.mimetype]) {
      return cb(
        new Error("Only JPG, PNG, WEBP and GIF images are allowed")
      );
    }

    cb(null, true);
  }
});

// Upload error handler
const uploadImage = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    next();
  });
};

// Delete old uploaded image safely
const deleteOldImage = (imagePath) => {
  if (!imagePath || typeof imagePath !== "string") return;

  const filename = path.basename(imagePath);

  if (!filename.startsWith("event-")) return;

  const fullPath = path.join(uploadDir, filename);

  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
};

// Ticket price validation
const getValidTicketPrice = (value) => {
  if (
    value === undefined ||
    value === null ||
    String(value).trim() === ""
  ) {
    return null;
  }

  const price = Number(value);

  if (!Number.isFinite(price) || price < 0) {
    return null;
  }

  return price;
};

// GET ALL EVENTS
router.get("/", async (req, res) => {
  try {
    const [events] = await pool.execute(
      "SELECT * FROM events ORDER BY date ASC"
    );

    res.json({
      success: true,
      events
    });

  } catch (error) {
    console.error("Fetch Events Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch events"
    });
  }
});

// GET SINGLE EVENT
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    const [events] = await pool.execute(
      "SELECT * FROM events WHERE id = ?",
      [id]
    );

    if (!events.length) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    res.json({
      success: true,
      event: events[0]
    });

  } catch (error) {
    console.error("Get Event Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load event"
    });
  }
});

// CREATE EVENT
router.post(
  "/",
  protect,
  adminOnly,
  uploadImage,
  async (req, res) => {
    try {
      const {
        title,
        category,
        description,
        date,
        time,
        venue,
        capacity,
        ticket_price
      } = req.body;

      if (
        !title?.trim() ||
        !category ||
        !description?.trim() ||
        !date ||
        !time ||
        !venue?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Please fill all required fields"
        });
      }

      const price = getValidTicketPrice(ticket_price);
      const maxCapacity = Number(capacity || 100);

      if (price === null) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket price"
        });
      }

      if (!Number.isInteger(maxCapacity) || maxCapacity < 1) {
        return res.status(400).json({
          success: false,
          message: "Invalid event capacity"
        });
      }

      // Save image path in database
      const image = req.file
        ? `/uploads/${req.file.filename}`
        : "";

      const [result] = await pool.execute(
        `INSERT INTO events
        (
          title,
          category,
          description,
          date,
          time,
          venue,
          capacity,
          ticket_price,
          image,
          created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          title.trim(),
          category,
          description.trim(),
          date,
          time,
          venue.trim(),
          maxCapacity,
          price,
          image,
          req.user.id
        ]
      );

      res.status(201).json({
        success: true,
        message: "Event created successfully",
        eventId: result.insertId,
        image
      });

    } catch (error) {
      console.error("Create Event Error:", error);

      if (req.file) {
        deleteOldImage(`/uploads/${req.file.filename}`);
      }

      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// UPDATE EVENT
router.put(
  "/:id",
  protect,
  adminOnly,
  uploadImage,
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid event ID"
        });
      }

      const {
        title,
        category,
        description,
        date,
        time,
        venue,
        capacity,
        ticket_price,
        removeImage
      } = req.body;

      const price = getValidTicketPrice(ticket_price);
      const maxCapacity = Number(capacity);

      if (
        !title?.trim() ||
        !category ||
        !description?.trim() ||
        !date ||
        !time ||
        !venue?.trim() ||
        price === null ||
        !Number.isInteger(maxCapacity) ||
        maxCapacity < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid event details"
        });
      }

      const [oldEvents] = await pool.execute(
        "SELECT id, image FROM events WHERE id = ?",
        [id]
      );

      if (!oldEvents.length) {
        return res.status(404).json({
          success: false,
          message: "Event not found"
        });
      }

      const oldImage = oldEvents[0].image || "";

      let image = oldImage;

      if (req.file) {
        image = `/uploads/${req.file.filename}`;
      } else if (removeImage === "true") {
        image = "";
      }

      await pool.execute(
        `UPDATE events SET
          title = ?,
          category = ?,
          description = ?,
          date = ?,
          time = ?,
          venue = ?,
          capacity = ?,
          ticket_price = ?,
          image = ?
        WHERE id = ?`,
        [
          title.trim(),
          category,
          description.trim(),
          date,
          time,
          venue.trim(),
          maxCapacity,
          price,
          image,
          id
        ]
      );

      // Delete previous image only after successful DB update
      if (
        oldImage &&
        oldImage !== image
      ) {
        deleteOldImage(oldImage);
      }

      res.json({
        success: true,
        message: "Event updated successfully",
        image
      });

    } catch (error) {
      console.error("Update Event Error:", error);

      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// DELETE EVENT
router.delete("/:id", protect, adminOnly, async (req, res) => {
  let connection;

  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [events] = await connection.execute(
      "SELECT id, image FROM events WHERE id = ?",
      [id]
    );

    if (!events.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    await connection.execute(
      "DELETE FROM registrations WHERE event_id = ?",
      [id]
    );

    await connection.execute(
      "DELETE FROM events WHERE id = ?",
      [id]
    );

    await connection.commit();

    deleteOldImage(events[0].image);

    res.json({
      success: true,
      message: "Event deleted successfully"
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Delete Event Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete event"
    });

  } finally {
    if (connection) connection.release();
  }
});

export default router;
