
import express from "express";
import pool from "../config/db.js";
import { sendPasswordResetEmail } from "../utils/passwordResetEmail.js";

import {
  randomInt,
  randomBytes,
  createHmac,
  timingSafeEqual
} from "crypto";

import bcrypt from "bcryptjs";

const router = express.Router();

const hashValue = (value) => {
  return createHmac(
    "sha256",
    process.env.OTP_SECRET
  )
    .update(value)
    .digest("hex");
};

const safeCompare = (a, b) => {
  const first = Buffer.from(a, "hex");
  const second = Buffer.from(b, "hex");

  return (
    first.length === second.length &&
    timingSafeEqual(first, second)
  );
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// =====================================
// 1. SEND OTP
// POST /api/password/forgot
// =====================================

router.post("/forgot", async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    const [users] = await pool.execute(
      `SELECT id, email
       FROM users
       WHERE LOWER(email) = ?
       LIMIT 1`,
      [email]
    );

    // Do not reveal whether an account exists.
    if (!users.length) {
      return res.status(200).json({
        success: true,
        message: "If an account exists, an OTP will be sent."
      });
    }

    const otp = String(randomInt(100000, 1000000));

    const otpHash = hashValue(otp);

    const expiresAt = new Date(
      Date.now() + 5 * 60 * 1000
    );

    await pool.execute(
      `INSERT INTO password_reset_otps
       (email, otp_hash, expires_at, attempts)
       VALUES (?, ?, ?, 0)`,
      [email, otpHash, expiresAt]
    );

    try {
      await sendPasswordResetEmail({
        email,
        otp
      });
    } catch (mailError) {
      console.error("OTP Email Error:", mailError);

      await pool.execute(
        `DELETE FROM password_reset_otps
         WHERE email = ?
         AND otp_hash = ?
         AND used_at IS NULL`,
        [email, otpHash]
      );

      return res.status(500).json({
        success: false,
        message: "Unable to send OTP. Please try again."
      });
    }

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully to your email."
    });

  } catch (error) {
    console.error("Forgot Password Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process your request."
    });
  }
});

// =====================================
// 2. VERIFY OTP
// POST /api/password/verify-otp
// =====================================

router.post("/verify-otp", async (req, res) => {
  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();

    const otp = String(req.body.otp || "").trim();

    if (!emailRegex.test(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email and 6-digit OTP."
      });
    }

    const [rows] = await pool.execute(
      `SELECT *
       FROM password_reset_otps
       WHERE email = ?
       AND used_at IS NULL
       AND expires_at > NOW()
       AND verified_at IS NULL
       ORDER BY id DESC
       LIMIT 1`,
      [email]
    );

    if (!rows.length) {
      return res.status(400).json({
        success: false,
        message: "OTP expired or invalid. Request a new OTP."
      });
    }

    const record = rows[0];

    if (Number(record.attempts) >= 5) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect attempts. Request a new OTP."
      });
    }

    const submittedHash = hashValue(otp);

    if (!safeCompare(submittedHash, record.otp_hash)) {
      await pool.execute(
        `UPDATE password_reset_otps
         SET attempts = attempts + 1
         WHERE id = ?`,
        [record.id]
      );

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP. Please try again."
      });
    }

    const resetToken = randomBytes(32).toString("hex");

    const resetTokenHash = hashValue(resetToken);

    const resetExpiry = new Date(
      Date.now() + 10 * 60 * 1000
    );

    await pool.execute(
      `UPDATE password_reset_otps
       SET verified_at = NOW(),
           reset_token_hash = ?,
           reset_token_expires_at = ?
       WHERE id = ?`,
      [
        resetTokenHash,
        resetExpiry,
        record.id
      ]
    );

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully.",
      resetToken
    });

  } catch (error) {
    console.error("OTP Verification Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify OTP."
    });
  }
});

// =====================================
// 3. RESET PASSWORD
// POST /api/password/reset
// =====================================

router.post("/reset", async (req, res) => {
  let connection;

  try {
    const email = String(req.body.email || "")
      .trim()
      .toLowerCase();

    const resetToken = String(
      req.body.resetToken || ""
    );

    const newPassword = String(
      req.body.newPassword || ""
    );

    if (!emailRegex.test(email) || !resetToken) {
      return res.status(400).json({
        success: false,
        message: "Invalid reset request."
      });
    }

    if (
      newPassword.length < 8 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must contain 8 characters, uppercase, lowercase and a number."
      });
    }

    connection = await pool.getConnection();

    await connection.beginTransaction();

    const [rows] = await connection.execute(
      `SELECT *
       FROM password_reset_otps
       WHERE email = ?
       AND used_at IS NULL
       AND verified_at IS NOT NULL
       AND reset_token_expires_at > NOW()
       ORDER BY id DESC
       LIMIT 1
       FOR UPDATE`,
      [email]
    );

    if (!rows.length) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Reset session expired. Please start again."
      });
    }

    const record = rows[0];

    const submittedHash = hashValue(resetToken);

    if (
      !record.reset_token_hash ||
      !safeCompare(
        submittedHash,
        record.reset_token_hash
      )
    ) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Invalid password reset session."
      });
    }

    const hashedPassword = await bcrypt.hash(
      newPassword,
      12
    );

    const [updateResult] = await connection.execute(
      `UPDATE users
       SET password = ?
       WHERE LOWER(email) = ?`,
      [hashedPassword, email]
    );

    if (updateResult.affectedRows !== 1) {
      throw new Error("Unable to update password.");
    }

    await connection.execute(
      `UPDATE password_reset_otps
       SET used_at = NOW()
       WHERE id = ?`,
      [record.id]
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. Please login."
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Reset Password Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password."
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});

export default router;
