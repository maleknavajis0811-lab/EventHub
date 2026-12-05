
import { useEffect, useState, useCallback } from "react";

import {
  Users,
  UserCheck,
  Clock,
  Search,
  CalendarDays,
  MapPin,
  RefreshCw
} from "lucide-react";

import toast from "react-hot-toast";
import Swal from "sweetalert2";

import api from "../api";

// =====================================
// NORMALIZE PARTICIPANT DATA
// =====================================

const normalizeParticipant = (p) => {
  const registrationStatus = String(
    p.registration_status || p.status || "confirmed"
  ).toLowerCase();

  const ticketStatus = String(
    p.check_in_status || p.ticket_status || "unused"
  ).toLowerCase();

  const attendanceTime =
    p.attendance_time ||
    p.checked_in_at ||
    p.check_in_time ||
    null;

  const checkedIn =
    registrationStatus === "confirmed" &&
    (ticketStatus === "used" || Boolean(attendanceTime));

  return {
    ...p,
    registration_id: p.registration_id || p.id,
    name: p.full_name || p.name || "Unknown Participant",
    email: p.email || "Not available",
    event_title: p.event_title || p.title || "Unknown Event",
    venue: p.venue || "Not specified",
    status: registrationStatus,
    ticket_status: ticketStatus,
    checked_in_at: attendanceTime,
    checked_in: checkedIn
  };
};

// =====================================
// PARTICIPANTS COMPONENT
// =====================================

export default function Participants() {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [updating, setUpdating] = useState(null);

  // =====================================
  // LOAD ONLY CONFIRMED PARTICIPANTS
  // =====================================

  const loadParticipants = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      }

      const res = await api.get(
        "/registrations/admin/participants"
      );

      const data = res.data.participants || [];

      const normalized = data
        .map(normalizeParticipant)
        .filter((p) => p.status === "confirmed");

      setParticipants(normalized);

    } catch (error) {
      console.error("Participants Error:", error);

      toast.error(
        error.response?.data?.message ||
        "Unable to load participants"
      );

    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, []);

  // =====================================
  // INITIAL LOAD + AUTO REFRESH
  // =====================================

  useEffect(() => {
    loadParticipants();

    const interval = setInterval(() => {
      loadParticipants(false);
    }, 5000);

    return () => clearInterval(interval);
  }, [loadParticipants]);

  // =====================================
  // CANCEL REGISTRATION
  // =====================================

  const cancelRegistration = async (id) => {
    if (!id) {
      toast.error("Invalid registration ID");
      return;
    }

    if (updating !== null) {
      return;
    }

    // CENTER SCREEN CONFIRMATION POPUP

    const result = await Swal.fire({
      title: "Cancel Registration?",

      text: "Are you sure you want to cancel this registration?",

      icon: "warning",

      showCancelButton: true,

      confirmButtonText: "Yes, Cancel Registration",

      cancelButtonText: "No, Keep It",

      confirmButtonColor: "#dc2626",

      cancelButtonColor: "#6b7280",

      reverseButtons: true,

      allowOutsideClick: false,

      allowEscapeKey: true,

      focusCancel: true,

      customClass: {
        popup: "eventhub-swal-popup",
        title: "eventhub-swal-title",
        confirmButton: "eventhub-swal-confirm",
        cancelButton: "eventhub-swal-cancel"
      }
    });

    // USER CLICKED CANCEL / KEEP

    if (!result.isConfirmed) {
      return;
    }

    try {
      setUpdating(id);

      // CALL BACKEND API

      await api.delete(`/registrations/${id}`);

      // IMMEDIATELY REMOVE FROM TABLE

      setParticipants((previous) =>
        previous.filter(
          (p) => Number(p.registration_id) !== Number(id)
        )
      );

      // SUCCESS POPUP

      await Swal.fire({
        title: "Registration Cancelled!",

        text: "The registration has been cancelled successfully.",

        icon: "success",

        confirmButtonText: "OK",

        confirmButtonColor: "#7042c7",

        timer: 2500,

        timerProgressBar: true,

        customClass: {
          popup: "eventhub-swal-popup",
          title: "eventhub-swal-title"
        }
      });

      // REFRESH PARTICIPANTS

      await loadParticipants(false);

    } catch (error) {
      console.error("Cancel Error:", error);

      // ERROR POPUP

      await Swal.fire({
        title: "Cancellation Failed!",

        text:
          error.response?.data?.message ||
          "Unable to cancel registration",

        icon: "error",

        confirmButtonText: "OK",

        confirmButtonColor: "#dc2626",

        customClass: {
          popup: "eventhub-swal-popup",
          title: "eventhub-swal-title"
        }
      });

    } finally {
      setUpdating(null);
    }
  };

  // =====================================
  // SEARCH + FILTER
  // =====================================

  const filtered = participants.filter((p) => {
    const term = search.toLowerCase();

    const matchesSearch =
      (p.name || "").toLowerCase().includes(term) ||
      (p.email || "").toLowerCase().includes(term) ||
      (p.event_title || "").toLowerCase().includes(term);

    const matchesFilter =
      filter === "all" ||
      (filter === "checked" && p.checked_in) ||
      (filter === "pending" && !p.checked_in);

    return matchesSearch && matchesFilter;
  });

  // =====================================
  // STATISTICS
  // =====================================

  const total = participants.length;

  const checked = participants.filter(
    (p) => p.checked_in
  ).length;

  const pending = participants.filter(
    (p) => !p.checked_in
  ).length;

  // =====================================
  // FORMAT DATE
  // =====================================

  const formatDate = (date) => {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "—";
    }

    return parsed.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  // =====================================
  // UI
  // =====================================

  return (
    <main className="participant-page">

      {/* HEADER */}

      <div className="participant-header">

        <div>
          <span className="participant-eyebrow">
            ADMINISTRATION
          </span>

          <h1>Participant Management</h1>

          <p>
            Manage registrations and monitor event attendance.
          </p>
        </div>

        <button
          className="participant-refresh"
          onClick={() => loadParticipants(true)}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={loading ? "scanner-spin" : ""}
          />

          Refresh
        </button>

      </div>

      {/* STATISTICS */}

      <div className="participant-stats">

        <div className="participant-stat">

          <div className="stat-icon purple">
            <Users />
          </div>

          <div>
            <span>Total Participants</span>
            <h2>{total}</h2>
          </div>

        </div>

        <div className="participant-stat">

          <div className="stat-icon green">
            <UserCheck />
          </div>

          <div>
            <span>Checked In</span>
            <h2>{checked}</h2>
          </div>

        </div>

        <div className="participant-stat">

          <div className="stat-icon orange">
            <Clock />
          </div>

          <div>
            <span>Not Checked In</span>
            <h2>{pending}</h2>
          </div>

        </div>

      </div>

      {/* PARTICIPANTS TABLE */}

      <div className="participant-card">

        {/* TOOLBAR */}

        <div className="participant-toolbar">

          <div>
            <h2>All Participants</h2>

            <p>
              View and manage confirmed registered attendees.
            </p>
          </div>

          <div className="participant-controls">

            <div className="participant-search">

              <Search size={18} />

              <input
                placeholder="Search participants..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >

              <option value="all">
                All Participants
              </option>

              <option value="checked">
                Checked In
              </option>

              <option value="pending">
                Not Checked In
              </option>

            </select>

          </div>

        </div>

        {/* LOADING */}

        {loading ? (

          <div className="participant-empty">
            Loading participants...
          </div>

        ) : filtered.length === 0 ? (

          <div className="participant-empty">

            <Users size={40} />

            <h3>No participants found</h3>

            <p>
              No confirmed registrations are available.
            </p>

          </div>

        ) : (

          <div className="participant-table-wrap">

            <table className="participant-table">

              <thead>
                <tr>
                  <th>Participant</th>
                  <th>Event</th>
                  <th>Registration</th>
                  <th>Check-in Status</th>
                  <th>Attendance Time</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {filtered.map((p) => (

                  <tr key={p.registration_id}>

                    {/* PARTICIPANT */}

                    <td>

                      <div className="participant-user">

                        <div className="participant-avatar">
                          {p.name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <strong>{p.name}</strong>
                          <small>{p.email}</small>
                        </div>

                      </div>

                    </td>

                    {/* EVENT */}

                    <td>

                      <div className="participant-event">

                        <CalendarDays size={15} />

                        <span>{p.event_title}</span>

                      </div>

                      <small className="participant-venue">

                        <MapPin size={13} />

                        {p.venue}

                      </small>

                    </td>

                    {/* REGISTRATION STATUS */}

                    <td>

                      <span className="registration-badge confirmed">
                        Confirmed
                      </span>

                    </td>

                    {/* CHECK-IN STATUS */}

                    <td>

                      <span
                        className={`attendance-badge ${
                          p.checked_in ? "checked" : "pending"
                        }`}
                      >

                        {p.checked_in
                          ? "✓ Checked In"
                          : "◷ Pending"}

                      </span>

                    </td>

                    {/* ATTENDANCE TIME */}

                    <td>

                      {p.checked_in
                        ? formatDate(p.checked_in_at)
                        : "—"}

                    </td>

                    {/* ACTION */}

                    <td>

                      <button
                        className="participant-status-select"

                        disabled={
                          updating !== null
                        }

                        onClick={() =>
                          cancelRegistration(p.registration_id)
                        }
                      >

                        {updating === p.registration_id
                          ? "Cancelling..."
                          : "Cancel"}

                      </button>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

        {/* FOOTER */}

        <div className="participant-footer">

          Showing {filtered.length} of {total} confirmed participants

          <span style={{ marginLeft: 12 }}>
            Auto refresh: 5 seconds
          </span>

        </div>

      </div>

    </main>
  );
}
