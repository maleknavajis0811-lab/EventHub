
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  MapPin,
  Ticket,
  Search,
  RefreshCw,
  CalendarCheck,
  ArrowUpRight
} from "lucide-react";

import toast from "react-hot-toast";
import Swal from "sweetalert2";

import api from "../api";

export default function ManageEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [search, setSearch] = useState("");

  // SWEETALERT COMMON STYLE
  const showAlert = (options) => {
    return Swal.fire({
      heightAuto: false,
      confirmButtonColor: "#7042c7",
      cancelButtonColor: "#64748b",
      customClass: {
        popup: "event-swal-popup",
        title: "event-swal-title",
        confirmButton: "event-swal-confirm",
        cancelButton: "event-swal-cancel"
      },
      ...options
    });
  };

  // LOAD EVENTS
  const load = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      const res = await api.get("/events");
      const data = res.data;

      const eventList = Array.isArray(data)
        ? data
        : Array.isArray(data.events)
          ? data.events
          : [];

      setEvents(eventList);

    } catch (error) {
      console.error("Load Events Error:", error);

      toast.error(
        error.response?.data?.message ||
        "Unable to load events"
      );

      setEvents([]);

    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    load();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // DELETE EVENT
  const remove = async (id) => {
    if (!id) {
      toast.error("Event ID is missing");
      return;
    }

    const result = await showAlert({
      icon: "warning",
      title: "Delete Event?",
      text: "Are you sure you want to delete this event? This action cannot be undone.",
      showCancelButton: true,
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "No, Keep It",
      reverseButtons: true,
      focusCancel: true
    });

    if (!result.isConfirmed) return;

    try {
      setDeleting(id);

      await api.delete(`/events/${id}`);

      // REMOVE EVENT IMMEDIATELY
      setEvents((previous) =>
        previous.filter(
          (event) =>
            Number(event.id ?? event.event_id) !== Number(id)
        )
      );

      // SUCCESS POPUP
      await showAlert({
        icon: "success",
        title: "Event Deleted!",
        text: "Your event has been deleted successfully.",
        confirmButtonText: "OK"
      });

    } catch (error) {
      console.error("Delete Event Error:", error);

      showAlert({
        icon: "error",
        title: "Delete Failed!",
        text:
          error.response?.data?.message ||
          "Unable to delete this event. Please try again.",
        confirmButtonText: "OK"
      });

    } finally {
      setDeleting(null);
    }
  };

  // SEARCH FILTER
  const filteredEvents = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return events;

    return events.filter((event) =>
      [
        event.title,
        event.name,
        event.category,
        event.venue,
        event.location
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(keyword)
        )
    );
  }, [events, search]);

  // DATE FORMAT
  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Date unavailable";
    }

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC"
    });
  };

  // UPCOMING EVENTS
  const today = new Date().setHours(0, 0, 0, 0);

  const upcomingEvents = events.filter(
    (event) =>
      event.date &&
      new Date(event.date).getTime() >= today
  ).length;

  // PAST EVENTS
  const pastEvents = events.filter(
    (event) =>
      event.date &&
      new Date(event.date).getTime() < today
  ).length;

  return (
    <main className="manage-events-page">

      {/* PAGE HEADER */}
      <div className="manage-events-header">
        <div>
          <span className="manage-events-eyebrow">
            <span className="manage-live-dot"></span>
            ADMINISTRATION
          </span>

          <h1>Event Management</h1>

          <p>
            Manage, organize and monitor all your events in one place.
          </p>
        </div>

        <div className="manage-header-actions">

          <button
            className="manage-refresh-btn"
            onClick={() => load(true)}
            disabled={loading}
            type="button"
          >
            <RefreshCw
              size={17}
              className={loading ? "manage-spinner" : ""}
            />
            Refresh
          </button>

          <Link to="/add-event" className="manage-add-btn">
            <Plus size={19} />
            Add New Event
          </Link>

        </div>
      </div>

      {/* STATISTICS */}
      <div className="manage-stats-grid">

        <div className="manage-stat-card">
          <div className="manage-stat-icon purple">
            <CalendarDays size={23} />
          </div>

          <div>
            <span>Total Events</span>
            <h2>{events.length}</h2>
            <small>All created events</small>
          </div>

          <ArrowUpRight
            className="manage-stat-arrow"
            size={19}
          />
        </div>

        <div className="manage-stat-card">
          <div className="manage-stat-icon blue">
            <Ticket size={23} />
          </div>

          <div>
            <span>Upcoming Events</span>
            <h2>{upcomingEvents}</h2>
            <small>Events scheduled ahead</small>
          </div>

          <ArrowUpRight
            className="manage-stat-arrow"
            size={19}
          />
        </div>

        <div className="manage-stat-card">
          <div className="manage-stat-icon green">
            <CalendarCheck size={23} />
          </div>

          <div>
            <span>Past Events</span>
            <h2>{pastEvents}</h2>
            <small>Previously scheduled</small>
          </div>

          <ArrowUpRight
            className="manage-stat-arrow"
            size={19}
          />
        </div>

      </div>

      {/* EVENTS TABLE */}
      <section className="manage-table-card">

        <div className="manage-table-heading">

          <div>
            <h2>All Events</h2>
            <p>View and manage your event information.</p>
          </div>

          <div className="manage-search-box">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

        </div>

        {/* LOADING */}
        {loading ? (

          <div className="manage-loading">
            <RefreshCw
              size={27}
              className="manage-spinner"
            />

            <h3>Loading Events...</h3>

            <p>
              Please wait while we fetch your events.
            </p>
          </div>

        ) : filteredEvents.length === 0 ? (

          <div className="manage-empty">

            <div className="manage-empty-icon">
              <CalendarDays size={35} />
            </div>

            <h3>
              {search
                ? "No Matching Events"
                : "No Events Yet"}
            </h3>

            <p>
              {search
                ? "Try searching with a different keyword."
                : "Start by creating your first amazing event."}
            </p>

            {!search && (
              <Link
                to="/add-event"
                className="manage-add-btn"
              >
                <Plus size={18} />
                Create First Event
              </Link>
            )}

          </div>

        ) : (

          <>

            <div className="manage-table-scroll">

              <table className="manage-events-table">

                <thead>
                  <tr>
                    <th>EVENT DETAILS</th>
                    <th>CATEGORY</th>
                    <th>DATE</th>
                    <th>VENUE</th>
                    <th>CAPACITY</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredEvents.map((event, index) => {

                    const eventId =
                      event.id ?? event.event_id;

                    return (
                      <tr key={eventId ?? index}>

                        {/* EVENT DETAILS */}
                        <td>
                          <div className="manage-event-name">

                            <div className="manage-event-number">
                              {String(index + 1).padStart(2, "0")}
                            </div>

                            <div>
                              <strong>
                                {event.title ||
                                  event.name ||
                                  "Untitled Event"}
                              </strong>

                              <small>
                                Event ID: {eventId ?? "N/A"}
                              </small>
                            </div>

                          </div>
                        </td>

                        {/* CATEGORY */}
                        <td>
                          <span className="manage-category-badge">
                            {event.category || "General"}
                          </span>
                        </td>

                        {/* DATE */}
                        <td>
                          <div className="manage-date">
                            <CalendarDays size={16} />
                            {formatDate(event.date)}
                          </div>
                        </td>

                        {/* VENUE */}
                        <td>
                          <div className="manage-venue">
                            <MapPin size={16} />
                            {event.venue ||
                              event.location ||
                              "Not specified"}
                          </div>
                        </td>

                        {/* CAPACITY */}
                        <td>
                          <span className="manage-capacity">
                            {event.capacity ?? "N/A"}
                          </span>
                        </td>

                        {/* ACTIONS */}
                        <td>
                          <div className="manage-actions">

                            <Link
                              to={
                                eventId
                                  ? `/edit-event/${eventId}`
                                  : "#"
                              }
                              className="manage-edit-btn"
                              title="Edit Event"
                              onClick={(e) => {
                                if (!eventId) {
                                  e.preventDefault();
                                  toast.error(
                                    "Event ID not found"
                                  );
                                }
                              }}
                            >
                              <Pencil size={16} />
                            </Link>

                            <button
                              type="button"
                              className="manage-delete-btn"
                              title="Delete Event"
                              disabled={
                                !eventId ||
                                deleting === eventId
                              }
                              onClick={() =>
                                remove(eventId)
                              }
                            >
                              {deleting === eventId ? (
                                <RefreshCw
                                  size={16}
                                  className="manage-spinner"
                                />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>

                          </div>
                        </td>

                      </tr>
                    );

                  })}

                </tbody>

              </table>

            </div>

            {/* TABLE FOOTER */}
            <div className="manage-table-footer">

              <span>
                Showing{" "}
                <strong>{filteredEvents.length}</strong>
                {" "}of{" "}
                <strong>{events.length}</strong>
                {" "}events
              </span>

              <span className="manage-footer-status">
                <span></span>
                Data loaded
              </span>

            </div>

          </>

        )}

      </section>

      {/* FOOTER */}
      <div className="manage-page-footer">
        <span>EventHub Administration</span>
        <span>Manage your events with confidence.</span>
      </div>

    </main>
  );
}
