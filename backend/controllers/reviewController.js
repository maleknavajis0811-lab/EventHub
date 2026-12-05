
import { db } from "../config/db.js";

// ADD OR UPDATE REVIEW
export const addReview = async (req, res) => {
  try {
    const { event_id, rating, comment } = req.body;
    const user_id = req.user.id;

    if (!event_id || !rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid rating between 1 and 5"
      });
    }

    // Check whether event exists
    const [events] = await db.query(
      "SELECT id FROM events WHERE id = ?",
      [event_id]
    );

    if (!events.length) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    // Insert or update review
    await db.query(
      `INSERT INTO reviews
       (event_id, user_id, rating, comment)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       rating = VALUES(rating),
       comment = VALUES(comment)`,
      [event_id, user_id, rating, comment || ""]
    );

    res.status(200).json({
      success: true,
      message: "Review submitted successfully"
    });

  } catch (error) {
    console.error("Add Review Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to submit review"
    });
  }
};

// GET EVENT REVIEWS
export const getReviews = async (req, res) => {
  try {
    const { eventId } = req.params;

    const [reviews] = await db.query(
      `SELECT
        r.id,
        r.event_id,
        r.user_id,
        r.rating,
        r.comment,
        r.created_at,
        u.name AS user_name
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.event_id = ?
       ORDER BY r.created_at DESC`,
      [eventId]
    );

    const [summary] = await db.query(
      `SELECT
        COUNT(*) AS total_reviews,
        ROUND(AVG(rating), 1) AS average_rating
       FROM reviews
       WHERE event_id = ?`,
      [eventId]
    );

    res.status(200).json({
      success: true,
      reviews,
      summary: summary[0]
    });

  } catch (error) {
    console.error("Get Reviews Error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch reviews"
    });
  }
};
