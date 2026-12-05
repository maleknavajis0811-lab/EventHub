
import express from "express";
import pool from "../config/db.js";
import { protect, adminOnly } from "../middleware/auth.js";
import { randomUUID } from "crypto";
import { sendRegistrationEmail } from "../utils/registrationEmail.js";

const router = express.Router();

const allowedMethods = ["UPI", "CARD", "NETBANKING", "WALLET"];

const normalizeStatus = (value) =>
  String(value || "").trim().toLowerCase();

const normalizePaymentStatus = (value) =>
  String(value || "").trim().toUpperCase();

const getTicketCode = (id) =>
  `EVTH-${String(id).padStart(6, "0")}`;

const sendError = (res, error, fallback) => {
  console.error(fallback, error);

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode
      ? error.message
      : fallback
  });
};


// ======================================
// 1. EVENT REGISTRATION + DEMO PAYMENT
// POST /api/registrations/:eventId/checkout
// ======================================

router.post("/:eventId/checkout", protect, async (req, res) => {
  let connection;
  let transactionStarted = false;

  try {
    const eventId = Number(req.params.eventId);
    const userId = Number(req.user.id);

    const {
      full_name,
      email,
      phone,
      payment_method
    } = req.body;

    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid user"
      });
    }

    if (
      typeof full_name !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string" ||
      !full_name.trim() ||
      !email.trim() ||
      !phone.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all registration details"
      });
    }

    const cleanName = full_name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (cleanName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Name is too long"
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address"
      });
    }

    if (!/^[0-9]{10,15}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: "Invalid phone number"
      });
    }

    if (!allowedMethods.includes(payment_method)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method"
      });
    }

    connection = await pool.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    // LOCK EVENT TO PREVENT OVERBOOKING

    const [events] = await connection.execute(
      `SELECT
         id,
         title,
         date,
         time,
         venue,
         capacity,
         ticket_price
       FROM events
       WHERE id = ?
       FOR UPDATE`,
      [eventId]
    );

    if (!events.length) {
      throw Object.assign(new Error("Event not found"), {
        statusCode: 404
      });
    }

    const event = events[0];
    const amount = Number(event.ticket_price);
    const capacity = Number(event.capacity);

    if (!Number.isFinite(amount) || amount < 0) {
      throw Object.assign(new Error("Invalid ticket price"), {
        statusCode: 400
      });
    }

    if (!Number.isInteger(capacity) || capacity < 0) {
      throw Object.assign(new Error("Invalid event capacity"), {
        statusCode: 400
      });
    }

    // CHECK EXISTING REGISTRATION

    const [existing] = await connection.execute(
      `SELECT
         id,
         status,
         ticket_status
       FROM event_registrations
       WHERE user_id = ?
         AND event_id = ?
       ORDER BY id DESC
       LIMIT 1
       FOR UPDATE`,
      [userId, eventId]
    );

    if (
      existing.length &&
      normalizeStatus(existing[0].status) === "confirmed"
    ) {
      throw Object.assign(
        new Error("You are already registered for this event"),
        { statusCode: 409 }
      );
    }

    // CHECK CONFIRMED REGISTRATION COUNT

    const [counts] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM event_registrations
       WHERE event_id = ?
         AND LOWER(TRIM(status)) = 'confirmed'`,
      [eventId]
    );

    if (Number(counts[0].total) >= capacity) {
      throw Object.assign(
        new Error("Event is fully booked"),
        { statusCode: 400 }
      );
    }

    // DEMO PAYMENT

    const transactionId = `DEMO-${randomUUID()}`;

    let registrationId;

    if (existing.length) {
      // REUSE PREVIOUS CANCELLED REGISTRATION

      registrationId = existing[0].id;

      await connection.execute(
        `UPDATE event_registrations
         SET
           full_name = ?,
           email = ?,
           phone = ?,
           amount = ?,
           status = 'confirmed',
           ticket_status = 'unused',
           checked_in_at = NULL
         WHERE id = ?`,
        [
          cleanName,
          cleanEmail,
          cleanPhone,
          amount,
          registrationId
        ]
      );

    } else {
      // CREATE NEW REGISTRATION

      const [registration] = await connection.execute(
        `INSERT INTO event_registrations
         (
           event_id,
           user_id,
           full_name,
           email,
           phone,
           amount,
           status,
           ticket_status,
           checked_in_at
         )
         VALUES (?, ?, ?, ?, ?, ?, 'confirmed', 'unused', NULL)`,
        [
          eventId,
          userId,
          cleanName,
          cleanEmail,
          cleanPhone,
          amount
        ]
      );

      registrationId = registration.insertId;
    }

    // SAVE PAYMENT HISTORY

    const [payment] = await connection.execute(
      `INSERT INTO event_payments
       (
         registration_id,
         user_id,
         event_id,
         amount,
         payment_method,
         transaction_id,
         payment_status
       )
       VALUES (?, ?, ?, ?, ?, ?, 'SUCCESS')`,
      [
        registrationId,
        userId,
        eventId,
        amount,
        payment_method,
        transactionId
      ]
    );

    // COMMIT

    await connection.commit();
    transactionStarted = false;

    // SEND REGISTRATION EMAIL

    let emailSent = false;

    try {
      await sendRegistrationEmail({
        registration_id: registrationId,
        full_name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,

        event_title: event.title,
        event_date: event.date,
        event_time: event.time,
        venue: event.venue,

        amount,

        ticket_code: getTicketCode(registrationId),

        transaction_id: transactionId,
        payment_method
      });

      emailSent = true;

      console.log(
        "Registration confirmation email sent:",
        cleanEmail
      );

    } catch (emailError) {
      console.error("Registration Email Error:", emailError);
    }

    return res.status(201).json({
      success: true,

      message: emailSent
        ? "Registration successful! Confirmation email and digital ticket sent."
        : "Registration successful! Confirmation email could not be sent.",

      emailSent,

      registration: {
        id: registrationId,
        event_id: eventId,
        event_title: event.title,
        full_name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        amount,
        status: "confirmed",
        ticket_status: "unused",
        checked_in_at: null,
        ticket_code: getTicketCode(registrationId)
      },

      payment: {
        id: payment.insertId,
        transaction_id: transactionId,
        payment_method,
        amount,
        payment_status: "SUCCESS",
        mode: "DEMO"
      }
    });

  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Checkout Rollback Error:", rollbackError);
      }
    }

    return sendError(res, error, "Payment or registration failed");

  } finally {
    if (connection) {
      connection.release();
    }
  }
});


// ======================================
// 2. MY REGISTERED EVENTS
// GET /api/registrations/my/list
// ======================================

router.get("/my/list", protect, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT
         r.id AS registration_id,
         r.user_id,
         r.event_id,
         r.full_name,
         r.email,
         r.phone,
         r.amount,
         r.status,
         r.ticket_status,
         r.checked_in_at,

         e.title,
         e.category,
         e.date,
         e.time,
         e.venue,
         e.image,

         p.transaction_id,
         p.payment_method,
         p.payment_status,
         p.created_at AS payment_date

       FROM event_registrations r

       INNER JOIN events e
         ON e.id = r.event_id

       LEFT JOIN event_payments p
         ON p.id = (
           SELECT MAX(p2.id)
           FROM event_payments p2
           WHERE p2.registration_id = r.id
             AND p2.user_id = r.user_id
             AND p2.event_id = r.event_id
             AND UPPER(TRIM(p2.payment_status)) = 'SUCCESS'
         )

       WHERE r.user_id = ?
         AND LOWER(TRIM(r.status)) = 'confirmed'

       ORDER BY r.id DESC`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      registrations: rows
    });

  } catch (error) {
    return sendError(res, error, "Unable to fetch registrations");
  }
});


// ======================================
// 3. GET DIGITAL TICKET
// GET /api/registrations/ticket/:id
// ======================================

router.get("/ticket/:id", protect, async (req, res) => {
  try {
    const registrationId = Number(req.params.id);

    if (!Number.isInteger(registrationId) || registrationId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration ID"
      });
    }

    const [rows] = await pool.execute(
      `SELECT
         r.id AS registration_id,
         r.user_id,
         r.event_id,
         r.full_name,
         r.email,
         r.phone,
         r.amount,
         r.status AS registration_status,
         r.ticket_status,
         r.checked_in_at,

         e.title AS event_title,
         e.category,
         e.date,
         e.time,
         e.venue,
         e.image,

         p.id AS payment_id,
         p.transaction_id,
         p.payment_method,
         p.payment_status,
         p.created_at AS payment_date

       FROM event_registrations r

       INNER JOIN events e
         ON e.id = r.event_id

       INNER JOIN event_payments p
         ON p.id = (
           SELECT MAX(p2.id)
           FROM event_payments p2
           WHERE p2.registration_id = r.id
             AND p2.user_id = r.user_id
             AND p2.event_id = r.event_id
             AND UPPER(TRIM(p2.payment_status)) = 'SUCCESS'
         )

       WHERE r.id = ?
         AND r.user_id = ?
         AND LOWER(TRIM(r.status)) = 'confirmed'

       LIMIT 1`,
      [registrationId, req.user.id]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found or payment not confirmed"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Ticket loaded successfully",

      ticket: {
        ...rows[0],
        ticket_code: getTicketCode(registrationId)
      }
    });

  } catch (error) {
    return sendError(res, error, "Unable to load ticket");
  }
});


// ======================================
// 4. CANCEL REGISTRATION
// DELETE /api/registrations/:id
// USER: OWN REGISTRATION
// ADMIN: ANY REGISTRATION
// ======================================

router.delete("/:id", protect, async (req, res) => {
  try {
    const registrationId = Number(req.params.id);

    if (!Number.isInteger(registrationId) || registrationId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration ID"
      });
    }

    const isAdmin =
      normalizeStatus(req.user.role) === "admin";

    let result;

    if (isAdmin) {
      // ADMIN CAN CANCEL ANY REGISTRATION

      [result] = await pool.execute(
        `UPDATE event_registrations
         SET
           status = 'cancelled',
           ticket_status = 'cancelled'
         WHERE id = ?
           AND LOWER(TRIM(status)) = 'confirmed'`,
        [registrationId]
      );

    } else {
      // USER CAN CANCEL ONLY OWN REGISTRATION

      [result] = await pool.execute(
        `UPDATE event_registrations
         SET
           status = 'cancelled',
           ticket_status = 'cancelled'
         WHERE id = ?
           AND user_id = ?
           AND LOWER(TRIM(status)) = 'confirmed'`,
        [registrationId, req.user.id]
      );
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Registration not found or already cancelled"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Registration cancelled successfully"
    });

  } catch (error) {
    return sendError(res, error, "Unable to cancel registration");
  }
});


// ======================================
// 5. ADMIN PARTICIPANTS
// GET /api/registrations/admin/participants
// ======================================

router.get(
  "/admin/participants",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const [participants] = await pool.execute(
        `SELECT
           r.id AS registration_id,
           r.user_id,
           r.event_id,
           r.full_name,
           r.email,
           r.phone,
           r.amount,

           r.status,
           r.ticket_status,
           r.checked_in_at,

           e.title,
           e.date,
           e.time,
           e.venue,

           p.transaction_id,
           p.payment_method,
           p.payment_status,
           p.created_at AS payment_date

         FROM event_registrations r

         INNER JOIN events e
           ON e.id = r.event_id

         LEFT JOIN event_payments p
           ON p.id = (
             SELECT MAX(p2.id)
             FROM event_payments p2
             WHERE p2.registration_id = r.id
               AND p2.user_id = r.user_id
               AND p2.event_id = r.event_id
               AND UPPER(TRIM(p2.payment_status)) = 'SUCCESS'
           )

         ORDER BY r.id DESC`
      );

      return res.status(200).json({
        success: true,
        participants
      });

    } catch (error) {
      return sendError(res, error, "Unable to fetch participants");
    }
  }
);


// ======================================
// 6. ADMIN DASHBOARD STATISTICS
// GET /api/registrations/admin/stats
// ======================================

router.get(
  "/admin/stats",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const [
        [eventRows],
        [registrationRows],
        [cancelledRows],
        [paymentRows],
        [revenueRows],
        [userRows]
      ] = await Promise.all([
        pool.execute(
          `SELECT COUNT(*) AS total FROM events`
        ),

        pool.execute(
          `SELECT COUNT(*) AS total
           FROM event_registrations
           WHERE LOWER(TRIM(status)) = 'confirmed'`
        ),

        pool.execute(
          `SELECT COUNT(*) AS total
           FROM event_registrations
           WHERE LOWER(TRIM(status)) = 'cancelled'`
        ),

        pool.execute(
          `SELECT COUNT(*) AS total
           FROM event_payments
           WHERE UPPER(TRIM(payment_status)) = 'SUCCESS'`
        ),

        pool.execute(
          `SELECT COALESCE(SUM(amount), 0) AS total
           FROM event_payments
           WHERE UPPER(TRIM(payment_status)) = 'SUCCESS'`
        ),

        pool.execute(
          `SELECT COUNT(*) AS total FROM users`
        )
      ]);

      const cancelledRegistrations =
        Number(cancelledRows[0].total);

      return res.status(200).json({
        success: true,

        message: "Dashboard statistics loaded successfully",

        stats: {
          totalEvents: Number(eventRows[0].total),

          totalRegistrations:
            Number(registrationRows[0].total),

          cancelledRegistrations,
          cancelledBookings: cancelledRegistrations,

          totalPayments: Number(paymentRows[0].total),

          totalRevenue: Number(revenueRows[0].total),

          totalUsers: Number(userRows[0].total)
        }
      });

    } catch (error) {
      return sendError(
        res,
        error,
        "Unable to fetch dashboard statistics"
      );
    }
  }
);


// ======================================
// 7. ADMIN VERIFY + USE DIGITAL TICKET
// GET /api/registrations/admin/verify/:ticketCode
// ======================================

router.get(
  "/admin/verify/:ticketCode",
  protect,
  adminOnly,
  async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
      const { ticketCode } = req.params;

      // VALIDATE QR CODE

      const match = ticketCode.match(/^EVTH-(\d{6})$/);

      if (!match) {
        return res.status(400).json({
          success: false,
          valid: false,
          status: "INVALID",
          message: "Invalid ticket QR code"
        });
      }

      const registrationId = Number(match[1]);

      connection = await pool.getConnection();

      await connection.beginTransaction();
      transactionStarted = true;

      // LOCK REGISTRATION ROW

      const [rows] = await connection.execute(
        `SELECT
           r.id AS registration_id,
           r.user_id,
           r.event_id,
           r.full_name,
           r.email,
           r.phone,
           r.amount,

           r.status AS registration_status,
           r.ticket_status,
           r.checked_in_at,

           e.title AS event_title,
           e.date AS event_date,
           e.time AS event_time,
           e.venue,

           p.transaction_id,
           p.payment_method,
           p.payment_status

         FROM event_registrations r

         INNER JOIN events e
           ON e.id = r.event_id

         LEFT JOIN event_payments p
           ON p.id = (
             SELECT MAX(p2.id)
             FROM event_payments p2
             WHERE p2.registration_id = r.id
               AND p2.user_id = r.user_id
               AND p2.event_id = r.event_id
               AND UPPER(TRIM(p2.payment_status)) = 'SUCCESS'
           )

         WHERE r.id = ?

         LIMIT 1
         FOR UPDATE`,
        [registrationId]
      );

      if (!rows.length) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          valid: false,
          status: "INVALID",
          message: "Ticket not found"
        });
      }

      const ticket = rows[0];

      // CHECK REGISTRATION

      if (
        normalizeStatus(ticket.registration_status) !== "confirmed"
      ) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          valid: false,
          status: "INVALID",
          message: "Registration is cancelled or invalid"
        });
      }

      // CHECK PAYMENT

      if (
        normalizePaymentStatus(ticket.payment_status) !== "SUCCESS"
      ) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          valid: false,
          status: "INVALID",
          message: "Payment not completed"
        });
      }

      // CHECK ALREADY USED

      if (
        normalizeStatus(ticket.ticket_status) === "used" ||
        ticket.checked_in_at
      ) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          valid: false,
          status: "ALREADY_USED",
          message: "This ticket has already been used!",

          ticket: {
            ticket_code: ticketCode,
            registration_id: ticket.registration_id,
            participant_name: ticket.full_name,
            participant_email: ticket.email,
            event_title: ticket.event_title,
            status: "used",
            ticket_status: "used",
            checked_in_at: ticket.checked_in_at
          }
        });
      }

      // MARK TICKET AS USED AND SAVE CHECK-IN TIME

      const [updateResult] = await connection.execute(
        `UPDATE event_registrations
         SET
           ticket_status = 'used',
           checked_in_at = NOW()
         WHERE id = ?
           AND LOWER(TRIM(ticket_status)) = 'unused'
           AND LOWER(TRIM(status)) = 'confirmed'
           AND checked_in_at IS NULL`,
        [registrationId]
      );

      if (updateResult.affectedRows !== 1) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          valid: false,
          status: "ALREADY_USED",
          message: "This ticket has already been used!"
        });
      }

      // GET SAVED CHECK-IN TIME

      const [updatedRows] = await connection.execute(
        `SELECT checked_in_at
         FROM event_registrations
         WHERE id = ?`,
        [registrationId]
      );

      const checkedInAt = updatedRows[0].checked_in_at;

      // COMMIT

      await connection.commit();
      transactionStarted = false;

      return res.status(200).json({
        success: true,
        valid: true,
        status: "VALID",

        message: "Ticket verified successfully! Entry allowed.",

        ticket: {
          ticket_code: ticketCode,

          registration_id: ticket.registration_id,
          user_id: ticket.user_id,
          event_id: ticket.event_id,

          participant_name: ticket.full_name,
          participant_email: ticket.email,
          phone: ticket.phone,

          event_title: ticket.event_title,
          event_date: ticket.event_date,
          event_time: ticket.event_time,
          venue: ticket.venue,

          amount: ticket.amount,

          registration_status: ticket.registration_status,

          status: "used",
          ticket_status: "used",

          checked_in: true,
          checked_in_at: checkedInAt,

          transaction_id: ticket.transaction_id,
          payment_method: ticket.payment_method,
          payment_status: ticket.payment_status
        }
      });

    } catch (error) {
      if (connection && transactionStarted) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error("Verification Rollback Error:", rollbackError);
        }
      }

      console.error("Ticket Verification Error:", error);

      return res.status(500).json({
        success: false,
        valid: false,
        status: "ERROR",
        message: "Unable to verify ticket"
      });

    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);


export default router;
