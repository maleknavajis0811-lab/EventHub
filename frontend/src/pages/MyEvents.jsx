
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { QRCodeSVG } from "qrcode.react";
import {
  CalendarDays,
  MapPin,
  Ticket,
  ArrowRight,
  XCircle,
  Clock,
  Sparkles,
  RefreshCw
} from "lucide-react";

export default function MyEvents() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(null);

  const fetchMyEvents = async () => {
    try {
      setLoading(true);

      const response = await api.get("/registrations/my/list");
      const data = response.data;

      setEvents(
        Array.isArray(data)
          ? data
          : Array.isArray(data.registrations)
            ? data.registrations
            : []
      );
    } catch (error) {
      console.error("My Events Error:", error);

      Swal.fire({
        icon: "error",
        title: "Unable to Load Events",
        text:
          error.response?.data?.message ||
          "Unable to load your events",
        confirmButtonText: "OK",
        confirmButtonColor: "#6c4cf1",
        customClass: {
          popup: "event-swal-popup",
          title: "event-swal-title",
          confirmButton: "event-swal-confirm"
        }
      });

      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyEvents();
  }, []);

  const cancelRegistration = async (id) => {
    if (!id) {
      Swal.fire({
        icon: "error",
        title: "Invalid Registration",
        text: "Registration ID is missing.",
        confirmButtonColor: "#6c4cf1",
        customClass: {
          popup: "event-swal-popup",
          title: "event-swal-title",
          confirmButton: "event-swal-confirm"
        }
      });
      return;
    }

    const result = await Swal.fire({
      icon: "warning",
      title: "Cancel Registration?",
      text: "Are you sure you want to cancel this registration?",
      showCancelButton: true,
      confirmButtonText: "Yes, Cancel Registration",
      cancelButtonText: "No, Keep It",
      confirmButtonColor: "#e5484d",
      cancelButtonColor: "#6b7280",
      reverseButtons: true,
      focusCancel: true,
      customClass: {
        popup: "event-swal-popup",
        title: "event-swal-title",
        confirmButton: "event-swal-confirm",
        cancelButton: "event-swal-cancel"
      }
    });

    if (!result.isConfirmed) return;

    try {
      setCancelling(id);

      await api.delete(`/registrations/${id}`);

      setEvents((previousEvents) =>
        previousEvents.filter((item) => {
          const registrationId =
            item.registration_id ??
            item.id ??
            item._id;

          return String(registrationId) !== String(id);
        })
      );

      await Swal.fire({
        icon: "success",
        title: "Registration Cancelled!",
        text: "Your event registration has been cancelled successfully.",
        confirmButtonText: "OK",
        confirmButtonColor: "#6c4cf1",
        customClass: {
          popup: "event-swal-popup",
          title: "event-swal-title",
          confirmButton: "event-swal-confirm"
        }
      });

    } catch (error) {
      console.error("Cancellation Error:", error);

      Swal.fire({
        icon: "error",
        title: "Cancellation Failed",
        text:
          error.response?.data?.message ||
          "Something went wrong. Please try again.",
        confirmButtonText: "OK",
        confirmButtonColor: "#6c4cf1",
        customClass: {
          popup: "event-swal-popup",
          title: "event-swal-title",
          confirmButton: "event-swal-confirm"
        }
      });

    } finally {
      setCancelling(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    });
  };

  if (loading) {
    return (
      <div className="my-events-loading">
        <div className="loading-spinner"></div>
        <h3>Loading Your Bookings</h3>
        <p>Please wait while we fetch your tickets...</p>
      </div>
    );
  }

  return (
    <main className="my-events-page">

      <section className="my-events-header">
        <div>
          <span className="my-events-eyebrow">
            <Sparkles size={15} />
            YOUR EVENT EXPERIENCE
          </span>

          <h1>
            My Registered <span>Events</span>
          </h1>

          <p>
            All your bookings in one place.
            Access your digital tickets anytime.
          </p>
        </div>

        <div className="booking-count">
          <div className="booking-count-icon">
            <Ticket size={25} />
          </div>
          <div>
            <strong>{events.length}</strong>
            <span>Active Bookings</span>
          </div>
        </div>
      </section>

      <div className="my-events-toolbar">
        <div>
          <h2>My Bookings</h2>
          <p>Manage your registered events</p>
        </div>

        <button
          className="refresh-bookings"
          onClick={fetchMyEvents}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {events.length === 0 ? (
        <div className="my-events-empty">
          <div className="empty-ticket-icon">
            <Ticket size={42} />
          </div>

          <h2>No Bookings Yet!</h2>

          <p>
            You haven't registered for any events.
            Start exploring and discover something amazing.
          </p>

          <button
            className="explore-bookings-btn"
            onClick={() => navigate("/")}
          >
            Explore Events <ArrowRight size={17} />
          </button>
        </div>
      ) : (
        <div className="my-events-grid">

          {events.map((item, index) => {
            const id =
              item.registration_id ??
              item.id ??
              item._id;

            const eventId =
              item.event_id ??
              item.event?.id ??
              item.event?._id;

            const title =
              item.title ||
              item.event?.title ||
              "Event";

            const venue =
              item.venue ||
              item.event?.venue ||
              "Location unavailable";

            const date =
              item.date ||
              item.event?.date;

            const category =
              item.category ||
              item.event?.category ||
              "General";

            const bookingId =
              `EVTH-${String(id).padStart(6, "0")}`;

            return (
              <article
                className="premium-booking-card"
                key={id ?? index}
              >

                <div className="booking-card-top">
                  <div className="booking-event-icon">
                    <Ticket size={27} />
                  </div>

                  <span className="booking-status">
                    <span></span>
                    REGISTERED
                  </span>
                </div>

                <div className="booking-event-details">
                  <span className="booking-category">
                    {category}
                  </span>

                  <h3>{title}</h3>

                  <div className="booking-meta">
                    <p>
                      <MapPin size={17} />
                      {venue}
                    </p>

                    <p>
                      <CalendarDays size={17} />
                      {formatDate(date)}
                    </p>

                    <p>
                      <Clock size={17} />
                      {item.time || item.event?.time || "Time unavailable"}
                    </p>
                  </div>
                </div>

                <div className="booking-ticket-area">
                  <div className="booking-qr">
                    <QRCodeSVG
                      value={bookingId}
                      size={145}
                      level="H"
                      includeMargin={true}
                    />

                    <span>SCAN TO VERIFY TICKET</span>
                    <strong>{bookingId}</strong>
                  </div>
                </div>

                <div className="booking-card-actions">
                  <button
                    className="view-ticket-btn"
                    onClick={() => navigate(`/ticket/${id}`)}
                    disabled={!id}
                  >
                    <Ticket size={17} />
                    View Ticket
                    <ArrowRight size={16} />
                  </button>

                  <button
                    className="cancel-booking-btn"
                    onClick={() => cancelRegistration(id)}
                    disabled={cancelling === id}
                  >
                    <XCircle size={17} />
                    {cancelling === id ? "Cancelling..." : "Cancel"}
                  </button>
                </div>

              </article>
            );
          })}

        </div>
      )}

      <section className="booking-bottom-banner">
        <div className="banner-icon">
          <Sparkles size={28} />
        </div>

        <div>
          <h3>Ready for Your Next Experience?</h3>
          <p>
            Discover more exciting events and create unforgettable memories.
          </p>
        </div>

        <button onClick={() => navigate("/")}>
          Explore Events <ArrowRight size={17} />
        </button>
      </section>

    </main>
  );
}
