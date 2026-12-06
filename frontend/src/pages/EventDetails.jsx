import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import {
  CalendarDays,
  Clock3,
  MapPin,
  Users,
  ArrowLeft,
  Ticket,
  Tag,
  IndianRupee,
  Image as ImageIcon
} from "lucide-react";

import API from "../services/api";
import toast from "react-hot-toast";
import ReviewSection from "../components/ReviewSection";

// ======================================
// GET CORRECT IMAGE URL
// ======================================

const getImageUrl = (image) => {
  if (!image || typeof image !== "string") {
    return "";
  }

  const imagePath = image.trim();

  if (!imagePath) return "";

  // Already complete URL
  if (/^https?:\/\//i.test(imagePath)) {
    return imagePath;
  }

  // Backend server URL
  const baseURL =
    API.defaults.baseURL || "http://localhost:5000/api";

  const serverURL = baseURL.replace(/\/api\/?$/, "");

  // Normalize Windows path
  const cleanPath = imagePath.replace(/\\/g, "/");

  // Remove leading slash
  const finalPath = cleanPath.startsWith("/")
    ? cleanPath
    : `/${cleanPath}`;

  return `${serverURL}${finalPath}`;
};

// ======================================
// EVENT DETAILS COMPONENT
// ======================================

const EventDetails = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [imageError, setImageError] = useState(false);

  // ======================================
  // FETCH EVENT DETAILS
  // ======================================

  useEffect(() => {
    let active = true;

    const fetchEvent = async () => {
      try {
        setLoading(true);
        setErrorMessage("");
        setEvent(null);
        setImageError(false);

        if (
          !id ||
          !Number.isInteger(Number(id)) ||
          Number(id) <= 0
        ) {
          throw new Error("Invalid event ID");
        }

        const response = await API.get(`/events/${id}`);

        const responseData = response.data;

        const eventData =
          responseData?.event ||
          responseData?.data?.event ||
          responseData?.data ||
          responseData;

        const fetchedEventId =
          eventData?.id ??
          eventData?.event_id ??
          eventData?._id;

        if (!eventData || !fetchedEventId) {
          throw new Error("Event data not found");
        }

        if (!active) return;

        setEvent(eventData);
      } catch (error) {
        console.error("Event Fetch Error:", error);

        const message =
          error.response?.data?.message ||
          error.message ||
          "Unable to load event";

        if (active) {
          setErrorMessage(message);
          toast.error(message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchEvent();

    return () => {
      active = false;
    };
  }, [id]);

  // ======================================
  // REGISTER EVENT
  // ======================================

  const handleRegister = () => {
    const token = localStorage.getItem("token");

    if (!token || !user) {
      toast.info("Please login before registering");
      navigate("/login");
      return;
    }

    navigate(`/register-event/${id}`);
  };

  // ======================================
  // FORMAT DATE
  // ======================================

  const formatDate = (date) => {
    if (!date) return "Date not specified";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Date not specified";
    }

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    });
  };

  // ======================================
  // FORMAT PRICE
  // ======================================

  const formatPrice = (price) => {
    if (
      price === null ||
      price === undefined ||
      price === ""
    ) {
      return "Price not set";
    }

    const amount = Number(price);

    if (!Number.isFinite(amount) || amount < 0) {
      return "Price not set";
    }

    if (amount === 0) {
      return "Free";
    }

    return `₹${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  // ======================================
  // PRICE TEXT STYLE
  // ======================================

  const priceTextStyle = {
    color: "#111827"
  };

  // ======================================
  // LOADING
  // ======================================

  if (loading) {
    return (
      <div className="event-details-loading">
        <div className="event-loader"></div>

        <h3>Loading Event Details...</h3>

        <p>
          Please wait while we prepare your experience.
        </p>
      </div>
    );
  }

  // ======================================
  // EVENT NOT FOUND
  // ======================================

  if (!event) {
    return (
      <div className="event-details-error">
        <h2>Event Not Found</h2>

        <p>
          {errorMessage || "This event is unavailable."}
        </p>

        <button onClick={() => navigate("/")}>
          <ArrowLeft size={17} />
          Back to Events
        </button>
      </div>
    );
  }

  // ======================================
  // EVENT ID FOR REVIEWS
  // ======================================

  const eventId =
    event.id ??
    event.event_id ??
    event._id ??
    id;

  // ======================================
  // IMAGE URL
  // ======================================

  const imageURL = getImageUrl(event.image);

  // ======================================
  // EVENT DETAILS PAGE
  // ======================================

  return (
    <main className="event-details-page">
      <div className="event-details-container">

        {/* BACK BUTTON */}

        <button
          className="event-back-btn"
          onClick={() => navigate("/")}
        >
          <ArrowLeft size={18} />
          Back to Events
        </button>

        {/* EVENT HERO */}

        <section className="event-details-hero">

          {/* EVENT IMAGE */}

          <div className="event-details-image">
            {imageURL && !imageError ? (
              <img
                src={imageURL}
                alt={event.title || "Event"}
                className="event-main-image"
                onError={() => {
                  setImageError(true);
                }}
              />
            ) : (
              <div className="event-image-placeholder">
                <ImageIcon size={75} />

                <h3>
                  Event Image Not Available
                </h3>
              </div>
            )}

            <span className="event-details-category">
              <Tag size={14} />
              {event.category || "Special Event"}
            </span>
          </div>

          {/* EVENT HEADING */}

          <div className="event-details-heading">
            <span className="event-details-eyebrow">
              EVENTHUB EXPERIENCE
            </span>

            <h1>
              {event.title || event.name || "Untitled Event"}
            </h1>

            <p>
              {event.description ||
                "Join us for an amazing experience and create unforgettable memories."}
            </p>

            {/* TICKET PRICE */}

            <div className="event-ticket-price">
              <Ticket size={20} />

              <div>
                <span>TICKET PRICE</span>

                <h2 style={priceTextStyle}>
                  {formatPrice(event.ticket_price)}
                </h2>
              </div>
            </div>

          </div>
        </section>

        {/* EVENT INFORMATION */}

        <section className="event-information-grid">

          {/* DATE */}

          <div className="event-information-card">
            <div className="event-info-icon purple">
              <CalendarDays size={22} />
            </div>

            <div>
              <span>EVENT DATE</span>

              <h3>
                {formatDate(event.date)}
              </h3>
            </div>
          </div>

          {/* TIME */}

          <div className="event-information-card">
            <div className="event-info-icon blue">
              <Clock3 size={22} />
            </div>

            <div>
              <span>EVENT TIME</span>

              <h3>
                {event.time || "To be announced"}
              </h3>
            </div>
          </div>

          {/* VENUE */}

          <div className="event-information-card">
            <div className="event-info-icon pink">
              <MapPin size={22} />
            </div>

            <div>
              <span>VENUE</span>

              <h3>
                {event.venue ||
                  event.location ||
                  "Not specified"}
              </h3>
            </div>
          </div>

          {/* CAPACITY */}

          <div className="event-information-card">
            <div className="event-info-icon green">
              <Users size={22} />
            </div>

            <div>
              <span>CAPACITY</span>

              <h3>
                {event.capacity ?? "Not specified"}
              </h3>
            </div>
          </div>

          {/* PRICE */}

          <div className="event-information-card">
            <div className="event-info-icon purple">
              <IndianRupee size={22} />
            </div>

            <div>
              <span>TICKET PRICE</span>

              <h3 style={priceTextStyle}>
                {formatPrice(event.ticket_price)}
              </h3>
            </div>
          </div>

        </section>

        {/* EVENT DETAILS AND BOOKING */}

        <section className="event-details-bottom">

          {/* ABOUT EVENT */}

          <div className="event-about-card">
            <span className="event-details-eyebrow">
              ABOUT THE EVENT
            </span>

            <h2>Event Overview</h2>

            <p>
              {event.description ||
                "More information about this event will be available soon."}
            </p>

            <div className="event-extra-info">

              <div>
                <Tag size={18} />

                <span>
                  Category: {event.category || "General"}
                </span>
              </div>

              <div>
                <MapPin size={18} />

                <span>
                  Location: {event.venue || event.location || "TBA"}
                </span>
              </div>

              <div>
                <Ticket size={18} />

                <span>
                  Ticket Price:{" "}
                  <strong style={priceTextStyle}>
                    {formatPrice(event.ticket_price)}
                  </strong>
                </span>
              </div>

            </div>
          </div>

          {/* BOOKING CARD */}

          <div className="event-booking-card">
            <div className="booking-icon">
              <Ticket size={30} />
            </div>

            <span>DON'T MISS OUT</span>

            <h2>
              Be Part of Something Amazing!
            </h2>

            <p>
              Reserve your spot today and experience this event
              with EventHub.
            </p>

            <div className="booking-ticket-price">
              <span>Ticket Price</span>

              <h3 style={priceTextStyle}>
                {formatPrice(event.ticket_price)}
              </h3>
            </div>

            {/* ONLY ONE REGISTER BUTTON */}

            <button
              className="event-register-btn"
              onClick={handleRegister}
            >
              Register Now

              <ArrowLeft
                className="register-arrow"
                size={18}
              />
            </button>

            <small>
              Secure your event registration today.
            </small>
          </div>

        </section>

        {/* EVENT REVIEWS */}

        <section className="event-review-wrapper">
          <ReviewSection eventId={eventId} />
        </section>

      </div>
    </main>
  );
};

export default EventDetails;
