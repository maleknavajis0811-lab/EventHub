
const pool = require("../config/db");
const crypto = require("crypto");

// ======================================
// 1. CHECKOUT EVENT
// ======================================

exports.checkoutEvent = async (req, res) => {
  let connection;

  try {
    const eventId = Number(req.params.eventId);
    const userId = Number(req.user.id);

    const {
      full_name,
      email,
      phone,
      payment_method
    } = req.body;

    const allowedMethods = [
      "UPI",
      "CARD",
      "NETBANKING",
      "WALLET"
    ];

    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    if (!full_name?.trim() || !email?.trim() ||
        !phone?.trim() || !payment_method) {
      return res.status(400).json({
        success: false,
        message: "Please fill all registration details"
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

    // Get event details
    const [events] = await connection.execute(
      `SELECT id, title, ticket_price, capacity
       FROM events
       WHERE id = ?
       FOR UPDATE`,
      [eventId]
    );

    if (!events.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    const event = events[0];
    const amount = Number(event.ticket_price);

    if (!Number.isFinite(amount) || amount < 0) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Invalid event ticket price"
      });
    }

    // Check existing active registration
    const [existing] = await connection.execute(
      `SELECT id, status
       FROM event_registrations
       WHERE event_id = ?
       AND user_id = ?
       AND LOWER(status) = 'confirmed'
       LIMIT 1
       FOR UPDATE`,
      [eventId, userId]
    );

    if (existing.length) {
      await connection.rollback();

      return res.status(409).json({
        success: false,
        message: "You are already registered for this event"
      });
    }

    // Check event capacity
    const [countRows] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM event_registrations
       WHERE event_id = ?
       AND LOWER(status) = 'confirmed'`,
      [eventId]
    );

    if (Number(countRows[0].total) >= Number(event.capacity)) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Sorry, event is fully booked"
      });
    }

    // Demo payment
    const transactionId =
      "DEMO-" + crypto.randomUUID();

    // Create new registration
    const [registration] = await connection.execute(
      `INSERT INTO event_registrations
       (
         event_id,
         user_id,
         full_name,
         email,
         phone,
         amount,
         status
       )
       VALUES (?, ?, ?, ?, ?, ?, 'confirmed')`,
      [
        eventId,
        userId,
        full_name.trim(),
        email.trim(),
        phone.trim(),
        amount
      ]
    );

    // Save payment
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
        registration.insertId,
        userId,
        eventId,
        amount,
        payment_method,
        transactionId
      ]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Payment successful! Registration confirmed.",

      registration: {
        id: registration.insertId,
        event_id: eventId,
        event_title: event.title,
        full_name: full_name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        amount,
        status: "confirmed"
      },

      payment: {
        id: payment.insertId,
        transaction_id: transactionId,
        method: payment_method,
        amount,
        status: "SUCCESS",
        mode: "DEMO"
      }
    });

  } catch (error) {

    if (connection) {
      await connection.rollback();
    }

    console.error("Checkout Error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "You are already registered for this event"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Payment or registration failed"
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
};


// ======================================
// 2. CANCEL REGISTRATION
// ======================================

exports.cancelRegistration = async (req, res) => {

  try {
    const registrationId = Number(req.params.id);
    const userId = Number(req.user.id);

    if (!Number.isInteger(registrationId) || registrationId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration ID"
      });
    }

    let result;

    // Admin can cancel any booking
    if (req.user.role === "admin") {

      [result] = await pool.execute(
        `UPDATE event_registrations
         SET status = 'cancelled'
         WHERE id = ?
         AND LOWER(status) = 'confirmed'`,
        [registrationId]
      );

    } else {

      // Normal user can cancel only own booking
      [result] = await pool.execute(
        `UPDATE event_registrations
         SET status = 'cancelled'
         WHERE id = ?
         AND user_id = ?
         AND LOWER(status) = 'confirmed'`,
        [registrationId, userId]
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

    console.error("Cancel Registration Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to cancel registration"
    });
  }
};


// ======================================
// 3. ADMIN PARTICIPANTS
// ======================================

exports.getParticipants = async (req, res) => {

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

         e.title,
         e.date,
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
         )

       WHERE LOWER(r.status) = 'confirmed'

       ORDER BY r.id DESC`
    );

    return res.status(200).json({
      success: true,
      participants
    });

  } catch (error) {

    console.error("Participants Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch participants"
    });
  }
};


// ======================================
// 4. ADMIN DASHBOARD STATISTICS
// ======================================

exports.getDashboardStats = async (req, res) => {

  try {

    const [eventRows] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM events`
    );

    const [userRows] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM users`
    );

    const [registrationRows] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM event_registrations
       WHERE LOWER(status) = 'confirmed'`
    );

    const [cancelledRows] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM event_registrations
       WHERE LOWER(status) IN ('cancelled', 'canceled')`
    );

    return res.status(200).json({
      success: true,

      stats: {
        totalEvents: Number(eventRows[0].total),
        totalUsers: Number(userRows[0].total),
        totalRegistrations: Number(registrationRows[0].total),
        cancelledRegistrations: Number(cancelledRows[0].total)
      }
    });

  } catch (error) {

    console.error("Dashboard Stats Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load dashboard statistics"
    });
  }
};
