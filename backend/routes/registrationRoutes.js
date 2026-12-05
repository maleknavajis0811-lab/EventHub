
import express from "express";
import db from "../config/db.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { checkoutEvent } from "../controllers/registrationController.js";

const router = express.Router();

// REGISTER FOR EVENT
router.post("/:eventId", protect, async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = req.user.id;

    const [events] = await db.execute(
      "SELECT * FROM events WHERE id = ?",
      [eventId]
    );

    if (events.length === 0) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    const event = events[0];

    if (new Date(event.date) < new Date()) {
      return res.status(400).json({
        message: "This event has already passed"
      });
    }

    const [existing] = await db.execute(
      `SELECT * FROM registrations
       WHERE user_id = ? AND event_id = ?`,
      [userId, eventId]
    );

    if (
      existing.length > 0 &&
      existing[0].status === "registered"
    ) {
      return res.status(409).json({
        message: "Already registered"
      });
    }

    const [count] = await db.execute(
      `SELECT COUNT(*) AS total
       FROM registrations
       WHERE event_id = ? AND status = 'registered'`,
      [eventId]
    );

    if (Number(count[0].total) >= Number(event.capacity)) {
      return res.status(400).json({
        message: "Event is full"
      });
    }

    if (existing.length > 0) {
      await db.execute(
        `UPDATE registrations
         SET status = 'registered'
         WHERE id = ?`,
        [existing[0].id]
      );
    } else {
      await db.execute(
        `INSERT INTO registrations
         (user_id, event_id, status)
         VALUES (?, ?, 'registered')`,
        [userId, eventId]
      );
    }

    return res.status(201).json({
      success: true,
      message: "Registration successful!"
    });

  } catch (error) {
    console.error("Registration Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// DEMO PAYMENT CHECKOUT
router.post("/:eventId/checkout", protect, checkoutEvent);

// MY REGISTERED EVENTS
router.get("/my/list", protect, async (req, res) => {
  try {
    const [registrations] = await db.execute(
      `SELECT r.id AS registration_id,
              r.status,
              e.*
       FROM registrations r
       JOIN events e ON r.event_id = e.id
       WHERE r.user_id = ?
       AND r.status = 'registered'`,
      [req.user.id]
    );

    return res.json(registrations);

  } catch (error) {
    console.error("My Events Error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
});

// CANCEL REGISTRATION
router.delete("/:id", protect, async (req, res) => {
  try {
    const [result] = await db.execute(
      `UPDATE registrations
       SET status = 'cancelled'
       WHERE id = ? AND user_id = ?`,
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Registration not found"
      });
    }

    return res.json({
      success: true,
      message: "Registration cancelled"
    });

  } catch (error) {
    console.error("Cancel Registration Error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
});

// ADMIN: VIEW PARTICIPANTS
router.get(
  "/admin/participants",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const [participants] = await db.execute(
        `SELECT r.id, r.status, r.created_at,
                u.name, u.email,
                e.title, e.date, e.venue
         FROM registrations r
         JOIN users u ON r.user_id = u.id
         JOIN events e ON r.event_id = e.id
         ORDER BY r.created_at DESC`
      );

      return res.json(participants);

    } catch (error) {
      console.error("Participants Error:", error);

      return res.status(500).json({
        message: error.message
      });
    }
  }
);

export default router;
