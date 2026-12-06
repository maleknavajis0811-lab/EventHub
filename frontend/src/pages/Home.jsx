
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Search,
  SlidersHorizontal,
  CalendarDays,
  MapPin,
  ArrowUpDown,
  X,
  Target,
  Eye,
  Heart,
  Ticket,
  Users,
  ShieldCheck
} from "lucide-react";

import api from "../api";
import toast from "react-hot-toast";

import { getEventImage } from "../utils/imageStorage";

// =====================================
// EVENT IMAGE URL
// =====================================

const getEventImageUrl = (image) => {
  if (!image || typeof image !== "string") return "";

  const backendURL = "https://eventhub-1-yq5s.onrender.com";

  if (
    image.startsWith("data:") ||
    image.startsWith("blob:")
  ) {
    return image;
  }

  if (image.startsWith("http://localhost:5000")) {
    return image.replace(
      "http://localhost:5000",
      backendURL
    );
  }

  if (
    image.startsWith("https://") ||
    image.startsWith("http://")
  ) {
    return image;
  }

  const cleanImage = image.replace(/^\/+/, "");

  if (cleanImage.startsWith("uploads/")) {
    return `${backendURL}/${cleanImage}`;
  }

  return `${backendURL}/uploads/${cleanImage}`;
};

// =====================================
// GET EVENT IMAGE
// =====================================

const getDisplayEventImage = (event) => {
  const eventId =
    event.id ?? event.event_id ?? event._id;

  try {
    if (eventId) {
      const localImage = getEventImage(eventId);

      if (localImage) {
        return localImage;
      }
    }
  } catch (error) {
    console.error("Local image error:", error);
  }

  return getEventImageUrl(event.image);
};

// =====================================
// EVENT DATE
// =====================================

const getEventDate = (date) => {
  if (!date) return null;

  const timestamp = new Date(date).getTime();

  return Number.isNaN(timestamp)
    ? null
    : timestamp;
};

// =====================================
// HOME COMPONENT
// =====================================

function Home() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sortBy, setSortBy] = useState("upcoming");
  const [eventType, setEventType] = useState("all");

  // =====================================
  // FETCH EVENTS
  // =====================================

  const fetchEvents = async () => {
    try {
      setLoading(true);

      const response = await api.get("/events");
      const result = response.data;

      if (Array.isArray(result)) {
        setEvents(result);
      } else if (Array.isArray(result.events)) {
        setEvents(result.events);
      } else {
        setEvents([]);
      }

    } catch (error) {
      console.error("Event Fetch Error:", error);

      toast.error("Unable to load events");

      setEvents([]);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // =====================================
  // SCROLL TO ABOUT US
  // =====================================

  useEffect(() => {
    if (window.location.hash === "#about") {
      setTimeout(() => {
        document
          .getElementById("about")
          ?.scrollIntoView({
            behavior: "smooth"
          });
      }, 300);
    }
  }, []);

  // =====================================
  // UNIQUE CATEGORIES
  // =====================================

  const categories = useMemo(() => {
    const uniqueCategories = [
      ...new Set(
        events
          .map((event) => event.category?.trim())
          .filter(Boolean)
      )
    ];

    return ["All", ...uniqueCategories];
  }, [events]);

  // =====================================
  // SEARCH, FILTER AND SORT
  // =====================================

  const filteredEvents = useMemo(() => {
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const todayTime = today.getTime();

    let result = events.filter((event) => {
      const title = event.title || event.name || "";
      const description = event.description || "";
      const venue = event.venue || event.location || "";
      const eventCategory = event.category || "";

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        title.toLowerCase().includes(searchText) ||
        description.toLowerCase().includes(searchText) ||
        venue.toLowerCase().includes(searchText) ||
        eventCategory.toLowerCase().includes(searchText);

      const matchesCategory =
        category === "All" ||
        eventCategory === category;

      const timestamp = getEventDate(event.date);

      const matchesType =
        eventType === "all" ||
        (
          eventType === "upcoming" &&
          timestamp !== null &&
          timestamp >= todayTime
        ) ||
        (
          eventType === "past" &&
          timestamp !== null &&
          timestamp < todayTime
        );

      return (
        matchesSearch &&
        matchesCategory &&
        matchesType
      );
    });

    result.sort((a, b) => {
      const dateA = getEventDate(a.date);
      const dateB = getEventDate(b.date);

      if (dateA === null) return 1;
      if (dateB === null) return -1;

      if (sortBy === "oldest") {
        return dateA - dateB;
      }

      if (sortBy === "latest") {
        return dateB - dateA;
      }

      return dateA - dateB;
    });

    return result;

  }, [events, search, category, sortBy, eventType]);

  // =====================================
  // CLEAR FILTERS
  // =====================================

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setSortBy("upcoming");
    setEventType("all");
  };

  // =====================================
  // FORMAT DATE
  // =====================================

  const formatDate = (date) => {
    if (!date) {
      return "Date to be announced";
    }

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Date to be announced";
    }

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC"
    });
  };

  // =====================================
  // HANDLE EVENT IMAGE ERROR
  // =====================================

  const handleImageError = (e) => {
    const image = e.currentTarget;

    image.style.display = "none";

    const fallback =
      image.parentElement?.querySelector(
        ".event-image-fallback"
      );

    if (fallback) {
      fallback.style.display = "flex";
    }
  };

  // =====================================
  // SCROLL TO EVENTS
  // =====================================

  const scrollToEvents = () => {
    document
      .getElementById("events")
      ?.scrollIntoView({
        behavior: "smooth"
      });
  };

  // =====================================
  // RETURN UI
  // =====================================

  return (
    <div className="home-page">

      {/* HERO SECTION */}

      <section className="home-hero">

        <div className="hero-content">

          <span className="welcome-label">
            WELCOME TO EVENTHUB
          </span>

          <h1>
            Discover Amazing Events
            <br />
            Create Unforgettable Memories.
          </h1>

          <p>
            Explore exciting events, connect with people
            and experience unforgettable moments.
            Your next adventure starts here.
          </p>

          <div className="hero-buttons">

            <button
              className="primary-btn"
              onClick={() => navigate("/register")}
            >
              Get Started →
            </button>

            <button
              className="secondary-btn"
              onClick={scrollToEvents}
            >
              Explore Events
            </button>

          </div>

        </div>

        <div className="hero-icon">

          <div className="hero-globe-glow">

            <img
              src="/images/event-globe.png"
              alt="EventHub 3D Event Globe"
              className="hero-globe-image"
              onError={(e) => {
                console.error(
                  "Event Globe image not found:",
                  e.currentTarget.src
                );

                e.currentTarget.style.display = "none";
              }}
            />

          </div>

        </div>

      </section>

      {/* FEATURES SECTION */}

      <section className="features-section">

        <div className="feature-card">
          <h2>🎪</h2>
          <h3>Discover Events</h3>
          <p>Find exciting events around you.</p>
        </div>

        <div className="feature-card">
          <h2>📅</h2>
          <h3>Easy Booking</h3>
          <p>Register for your favourite events.</p>
        </div>

        <div className="feature-card">
          <h2>🌟</h2>
          <h3>Great Experiences</h3>
          <p>Create memories that last forever.</p>
        </div>

      </section>

      {/* EVENTS SECTION */}

      <section
        className="events-section"
        id="events"
      >

        <div className="section-heading">

          <div>
            <span className="welcome-label">
              EXPLORE
            </span>

            <h2>Discover Events</h2>

            <p>
              Find your next favourite experience.
            </p>
          </div>

          <button
            className="secondary-btn"
            onClick={fetchEvents}
            disabled={loading}
          >
            {loading
              ? "Refreshing..."
              : "↻ Refresh Events"}
          </button>

        </div>

        {/* SEARCH PANEL */}

        <div className="event-filter-panel">

          <div className="event-search-box">

            <Search size={20} />

            <input
              type="text"
              placeholder="Search events by name, venue or category..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />

            {search && (
              <button
                type="button"
                className="clear-search-btn"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <X size={18} />
              </button>
            )}

          </div>

          <div className="event-filter-row">

            <div className="event-filter-control">

              <label>
                <SlidersHorizontal size={16} />
                Category
              </label>

              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value)
                }
              >
                {categories.map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item === "All"
                      ? "All Categories"
                      : item}
                  </option>
                ))}
              </select>

            </div>

            <div className="event-filter-control">

              <label>
                <CalendarDays size={16} />
                Event Type
              </label>

              <select
                value={eventType}
                onChange={(e) =>
                  setEventType(e.target.value)
                }
              >
                <option value="all">
                  All Events
                </option>

                <option value="upcoming">
                  Upcoming Events
                </option>

                <option value="past">
                  Past Events
                </option>

              </select>

            </div>

            <div className="event-filter-control">

              <label>
                <ArrowUpDown size={16} />
                Sort By
              </label>

              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value)
                }
              >
                <option value="upcoming">
                  Nearest First
                </option>

                <option value="latest">
                  Latest First
                </option>

                <option value="oldest">
                  Oldest First
                </option>

              </select>

            </div>

            <button
              className="clear-filters-btn"
              onClick={clearFilters}
            >
              <X size={16} />
              Clear Filters
            </button>

          </div>

        </div>

        {/* RESULTS COUNT */}

        <div className="event-results-info">

          <p>
            Showing{" "}
            <strong>
              {filteredEvents.length}
            </strong>{" "}
            of{" "}
            <strong>
              {events.length}
            </strong>{" "}
            events
          </p>

        </div>

        {/* EVENT RESULTS */}

        {loading ? (

          <div className="empty-state">

            <h3>Loading Events...</h3>

            <p>
              Please wait while we fetch events.
            </p>

          </div>

        ) : events.length === 0 ? (

          <div className="empty-state">

            <h2>🎭</h2>

            <h3>No Events Available</h3>

            <p>
              New events will be displayed here soon.
            </p>

          </div>

        ) : filteredEvents.length === 0 ? (

          <div className="empty-state">

            <h2>🔍</h2>

            <h3>No Matching Events Found</h3>

            <p>
              Try changing your search or filter settings.
            </p>

            <button
              className="primary-btn"
              onClick={clearFilters}
            >
              Clear All Filters
            </button>

          </div>

        ) : (

          <div className="events-grid">

            {filteredEvents.map((event, index) => {

              const eventId =
                event.id ??
                event.event_id ??
                event._id;

              const eventImage =
                getDisplayEventImage(event);

              return (

                <div
                  className="event-card"
                  key={eventId ?? index}
                >

                  {/* EVENT IMAGE - UPDATED */}

                  <div className="event-image">

                    {/* Fallback Image */}

                    <div
                      className="event-image-fallback"
                      style={{
                        display: eventImage
                          ? "none"
                          : "flex"
                      }}
                    >
                      🎉
                    </div>

                    {/* Actual Event Image */}

                    {eventImage && (

                      <img
                        src={eventImage}
                        alt={
                          event.title ||
                          event.name ||
                          "Event"
                        }
                        className="event-card-image"
                        loading="lazy"
                        onError={handleImageError}
                      />

                    )}

                  </div>

                  {/* EVENT INFORMATION */}

                  <div className="event-info">

                    <h3>
                      {event.title ||
                        event.name ||
                        "Untitled Event"}
                    </h3>

                    <p>
                      {event.description ||
                        "Join us for an amazing experience."}
                    </p>

                    <div className="event-meta">

                      <span>
                        <MapPin size={15} />

                        {event.venue ||
                          event.location ||
                          "Location not available"}
                      </span>

                      <span>
                        <CalendarDays size={15} />

                        {formatDate(event.date)}
                      </span>

                    </div>

                    <button
                      className="primary-btn event-details-btn"
                      disabled={!eventId}
                      onClick={() =>
                        navigate(`/event/${eventId}`)
                      }
                    >
                      View Details →
                    </button>

                  </div>

                </div>

              );

            })}

          </div>

        )}

      </section>

      {/* CALL TO ACTION */}

      <section className="home-cta">

        <h2>
          Ready to Experience Something Amazing?
        </h2>

        <p>
          Join EventHub and discover your next
          unforgettable event.
        </p>

        <button
          className="primary-btn"
          onClick={() => navigate("/register")}
        >
          Create Your Account →
        </button>

      </section>

      {/* ABOUT US SECTION */}

      <section
        className="about-section"
        id="about"
      >

        <div className="about-container">

          <div className="about-content">

            <span className="welcome-label">
              ABOUT EVENTHUB
            </span>

            <h2>
              Making Every Event
              <span> Unforgettable.</span>
            </h2>

            <p>
              EventHub is a modern event management platform
              designed to make discovering, booking and
              managing events simple and enjoyable.
            </p>

            <p>
              Whether you love music, technology, education
              or entertainment, EventHub helps you discover
              exciting experiences and create unforgettable
              memories.
            </p>

            <button
              className="primary-btn"
              onClick={scrollToEvents}
            >
              Explore Events →
            </button>

          </div>

          <div className="about-visual">

            <div className="about-main-icon">
              🎉
            </div>

            <div className="about-floating-card">

              <span>🎟️</span>

              <div>
                <strong>Easy Booking</strong>

                <small>
                  Simple event registration
                </small>
              </div>

            </div>

            <div className="about-floating-card second">

              <span>📱</span>

              <div>
                <strong>Digital Tickets</strong>

                <small>
                  Smart QR verification
                </small>
              </div>

            </div>

          </div>

        </div>

        <div className="about-values">

          <div className="about-value-card">

            <div className="about-value-icon">
              <Target size={30} />
            </div>

            <h3>Our Mission</h3>

            <p>
              To make event discovery, registration and
              ticket management easy, accessible and reliable.
            </p>

          </div>

          <div className="about-value-card">

            <div className="about-value-icon">
              <Eye size={30} />
            </div>

            <h3>Our Vision</h3>

            <p>
              To connect people through amazing experiences
              and become a trusted destination for events.
            </p>

          </div>

          <div className="about-value-card">

            <div className="about-value-icon">
              <Heart size={30} />
            </div>

            <h3>Why Choose Us?</h3>

            <p>
              Discover events, book tickets online and
              access digital QR tickets in one place.
            </p>

          </div>

        </div>

        <div className="about-extra-features">

          <div>
            <Ticket size={25} />

            <h3>Digital Tickets</h3>

            <p>
              Convenient online ticket access.
            </p>
          </div>

          <div>
            <ShieldCheck size={25} />

            <h3>Secure Verification</h3>

            <p>
              QR-based ticket verification.
            </p>
          </div>

          <div>
            <Users size={25} />

            <h3>Easy Management</h3>

            <p>
              Simple event and participant management.
            </p>
          </div>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="home-footer">

        <h2>✦ EventHub</h2>

        <p>
          Making every event unforgettable.
        </p>

        <p>
          © 2026 EventHub. All Rights Reserved.
        </p>

      </footer>

    </div>
  );
}

export default Home;
