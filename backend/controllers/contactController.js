
import db from "../config/db.js";

// =====================================
// SEND CONTACT MESSAGE
// =====================================

export const sendContactMessage = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body || {};

    // Check required fields and data types
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof subject !== "string" ||
      typeof message !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    // Clean input values
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    // Check empty values
    if (
      !cleanName ||
      !cleanEmail ||
      !cleanSubject ||
      !cleanMessage
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter all fields"
      });
    }

    // Validate name length
    if (cleanName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must be under 100 characters"
      });
    }

    // Validate email length
    if (cleanEmail.length > 255) {
      return res.status(400).json({
        success: false,
        message: "Email is too long"
      });
    }

    // Validate subject length
    if (cleanSubject.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Subject must be under 150 characters"
      });
    }

    // Validate message length
    if (cleanMessage.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Message must be under 2000 characters"
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address"
      });
    }

    // Save contact message in MySQL
    const [result] = await db.execute(
      `INSERT INTO contact_messages
       (name, email, subject, message)
       VALUES (?, ?, ?, ?)`,
      [
        cleanName,
        cleanEmail,
        cleanSubject,
        cleanMessage
      ]
    );

    // Success response
    return res.status(201).json({
      success: true,
      message: "Your message has been sent successfully!",
      contactId: result.insertId
    });

  } catch (error) {
    console.error("Contact Message Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to send message. Please try again."
    });
  }
};
