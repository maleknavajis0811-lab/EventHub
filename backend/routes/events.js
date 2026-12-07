import express from "express";
import pool from "../config/db.js";
import { protect, adminOnly } from "../middleware/auth.js";

import multer from "multer";
import { v2 as cloudinary } from "cloudinary";

const router = express.Router();

// =====================================
// CLOUDINARY CONFIG
// =====================================

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// =====================================
// MULTER - IMAGE MEMORY STORAGE
// =====================================

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif"
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return cb(
        new Error("Only JPG, PNG, WEBP and GIF images are allowed")
      );
    }

    cb(null, true);
  }
});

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

// =====================================
// UPLOAD BUFFER TO CLOUDINARY
// =====================================

const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "eventhub/events",
        resource_type: "image"
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    stream.end(file.buffer);
  });
};

// =====================================
// TICKET PRICE VALIDATION
// =====================================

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

// =====================================
// GET ALL EVENTS
// =====================================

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

// =====================================
// GET SINGLE EVENT
// =====================================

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

// =====================================
// CREATE EVENT
// =====================================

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

      // Upload image to Cloudinary; save its permanent URL
      let image = "";

      if (req.file) {
        const uploadedImage = await uploadToCloudinary(req.file);
        image = uploadedImage.secure_url;
      }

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

      res.status(500).json({
        success: false,
        message: "Unable to create event"
      });
    }
  }
);

// =====================================
// UPDATE EVENT
// =====================================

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

      let image = oldEvents[0].image || "";

      if (req.file) {
        const uploadedImage = await uploadToCloudinary(req.file);
        image = uploadedImage.secure_url;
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

      res.json({
        success: true,
        message: "Event updated successfully",
        image
      });
    } catch (error) {
      console.error("Update Event Error:", error);

      res.status(500).json({
        success: false,
        message: "Unable to update event"
      });
    }
  }
);

// =====================================
// DELETE EVENT
// =====================================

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
      "SELECT id FROM events WHERE id = ?",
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
    if (connection) {
      connection.release();
    }
  }
});

export default router;
