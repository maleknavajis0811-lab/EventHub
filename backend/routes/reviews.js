
import express from "express";

import {
  addReview,
  getReviews
} from "../controllers/reviewController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Get all reviews for an event
router.get("/:eventId", getReviews);

// Add or update review (login required)
router.post("/", authMiddleware, addReview);

export default router;
