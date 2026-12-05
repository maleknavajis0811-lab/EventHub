
import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";

function ReviewSection({ eventId }) {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({
    total_reviews: 0,
    average_rating: 0
  });

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchReviews = async () => {
    try {
      const response = await api.get(`/reviews/${eventId}`);

      setReviews(response.data.reviews || []);
      setSummary(response.data.summary || {
        total_reviews: 0,
        average_rating: 0
      });
    } catch (error) {
      toast.error("Unable to load reviews");
    }
  };

  useEffect(() => {
    if (eventId) fetchReviews();
  }, [eventId]);

  const submitReview = async (e) => {
    e.preventDefault();

    if (!localStorage.getItem("token")) {
      toast.error("Please login first");
      return;
    }

    if (rating < 1 || rating > 5) {
      toast.error("Please select a rating");
      return;
    }

    try {
      setLoading(true);

      await api.post("/reviews", {
        event_id: eventId,
        rating,
        comment
      });

      toast.success("Review submitted successfully!");

      setRating(0);
      setComment("");

      await fetchReviews();

    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to submit review"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="review-section">

      <h2>Customer Reviews & Ratings</h2>

      <div className="review-summary">
        <h1>{Number(summary.average_rating || 0).toFixed(1)} / 5</h1>

        <div className="review-stars">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              fill={
                star <= Number(summary.average_rating || 0)
                  ? "#f59e0b"
                  : "none"
              }
              color="#f59e0b"
            />
          ))}
        </div>

        <p>{summary.total_reviews} Reviews</p>
      </div>

      <form onSubmit={submitReview} className="review-form">

        <h3>Write Your Review</h3>

        <div className="rating-input">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              size={30}
              fill={star <= rating ? "#f59e0b" : "none"}
              color="#f59e0b"
              onClick={() => setRating(star)}
              style={{ cursor: "pointer" }}
            />
          ))}
        </div>

        <textarea
          placeholder="Share your experience..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
        />

        <button
          type="submit"
          className="primary-btn"
          disabled={loading}
        >
          {loading ? "Submitting..." : "Submit Review"}
        </button>

      </form>

      <div className="reviews-list">

        <h3>All Reviews</h3>

        {reviews.length === 0 ? (
          <p>No reviews yet. Be the first to review!</p>
        ) : (
          reviews.map((review) => (
            <div className="review-card" key={review.id}>

              <h4>{review.user_name || "User"}</h4>

              <div className="review-stars">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={17}
                    fill={
                      star <= review.rating
                        ? "#f59e0b"
                        : "none"
                    }
                    color="#f59e0b"
                  />
                ))}
              </div>

              <p>{review.comment}</p>

              <small>
                {new Date(review.created_at).toLocaleDateString()}
              </small>

            </div>
          ))
        )}

      </div>

    </section>
  );
}

export default ReviewSection;
