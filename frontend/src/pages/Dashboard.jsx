
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import {
  CalendarDays,
  Users,
  Ticket,
  XCircle,
  QrCode,
  Plus,
  ArrowRight,
  CalendarCheck,
  Sparkles
} from "lucide-react";

import api from "../api";
import "./Dashboard.css";

function Dashboard({ user, setUser }) {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalEvents: 0,
    totalUsers: 0,
    totalRegistrations: 0,
    cancelledRegistrations: 0
  });

  const [loading, setLoading] = useState(true);

  const isAdmin = user?.role?.toLowerCase() === "admin";

  // FETCH ADMIN STATISTICS
  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    const fetchStats = async () => {
      try {
        setLoading(true);

        const token = localStorage.getItem("token");

        if (!token) {
          toast.error("Please login first");
          navigate("/login", { replace: true });
          return;
        }

        const res = await api.get(
          "/registrations/admin/stats",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = res.data?.stats || {};

        setStats({
          totalEvents: Number(data.totalEvents) || 0,
          totalUsers: Number(data.totalUsers) || 0,
          totalRegistrations: Number(data.totalRegistrations) || 0,
          cancelledRegistrations:
            Number(data.cancelledRegistrations) || 0
        });

      } catch (error) {
        console.error(
          "Dashboard Stats Error:",
          error.response?.data || error
        );

        if (error.response?.status === 401) {
          toast.error("Session expired. Please login again.");
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          if (setUser) setUser(null);
          navigate("/login", { replace: true });
        } else {
          toast.error(
            error.response?.data?.message ||
            "Unable to load dashboard statistics"
          );
        }

      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [isAdmin, navigate, setUser]);

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    if (setUser) {
      setUser(null);
    }

    toast.success("Logout successful!");

    navigate("/login", { replace: true });
  };

  // ADMIN STAT CARDS
  const statCards = [
    {
      title: "Total Events",
      value: stats.totalEvents,
      icon: CalendarDays,
      color: "purple",
      description: "Events created",
      action: "Manage Events",
      path: "/manage-events"
    },
    {
      title: "Total Users",
      value: stats.totalUsers,
      icon: Users,
      color: "blue",
      description: "Registered users"
    },
    {
      title: "Total Registrations",
      value: stats.totalRegistrations,
      icon: Ticket,
      color: "green",
      description: "Confirmed bookings",
      action: "View Participants",
      path: "/participants"
    },
    {
      title: "Cancelled",
      value: stats.cancelledRegistrations,
      icon: XCircle,
      color: "red",
      description: "Cancelled bookings"
    }
  ];

  return (
    <main className="modern-dashboard">

      {/* WELCOME SECTION */}
      <section className="dashboard-hero">

        <div className="hero-content">

          <span className="hero-badge">
            <Sparkles size={14} />
            {isAdmin ? "ADMIN CONTROL PANEL" : "USER DASHBOARD"}
          </span>

          <h1>
            Welcome back, {user?.name || "User"}!
            <span className="wave"> 👋</span>
          </h1>

          <p>
            {isAdmin
              ? "Manage your events, monitor registrations and grow your EventHub community."
              : "Discover exciting events and manage all your event bookings in one place."
            }
          </p>

          {isAdmin && (
            <button
              className="hero-button"
              onClick={() => navigate("/add-event")}
            >
              <Plus size={18} />
              Create New Event
            </button>
          )}

        </div>

        <div className="hero-decoration">
          <CalendarCheck size={115} strokeWidth={1} />
        </div>

      </section>

      {/* ADMIN DASHBOARD */}
      {isAdmin ? (
        <>

          {/* STATISTICS */}
          <section className="stats-section">

            <div className="dashboard-section-heading">

              <div>
                <span className="section-eyebrow">
                  OVERVIEW
                </span>

                <h2>Dashboard Statistics</h2>

                <p>
                  Here's what's happening with your EventHub.
                </p>
              </div>

              <span className="live-indicator">
                <span></span>
                Live Overview
              </span>

            </div>

            <div className="stats-grid">

              {statCards.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    className={`stat-card ${item.color}`}
                    key={item.title}
                  >

                    <div className="stat-card-top">

                      <div className="stat-icon">
                        <Icon size={23} />
                      </div>

                      <span className="stat-label">
                        {item.title}
                      </span>

                    </div>

                    <h3>
                      {loading ? "..." : item.value}
                    </h3>

                    <p>{item.description}</p>

                    {item.action && (
                      <button
                        className="stat-action"
                        onClick={() => navigate(item.path)}
                      >
                        {item.action}
                        <ArrowRight size={15} />
                      </button>
                    )}

                  </div>
                );
              })}

            </div>

          </section>

          {/* QUICK ACTIONS */}
          <section className="quick-section">

            <div className="dashboard-section-heading">

              <div>
                <span className="section-eyebrow">
                  QUICK ACCESS
                </span>

                <h2>Manage Your Platform</h2>

                <p>
                  Access important EventHub features quickly.
                </p>
              </div>

            </div>

            <div className="quick-grid">

              <div className="quick-card scanner-card">

                <div className="quick-icon">
                  <QrCode size={27} />
                </div>

                <div>
                  <h3>QR Ticket Scanner</h3>
                  <p>
                    Scan and verify participant digital tickets instantly.
                  </p>
                </div>

                <button onClick={() => navigate("/ticket-scanner")}>
                  Open QR Scanner
                  <ArrowRight size={17} />
                </button>

              </div>

              <div className="quick-card events-card">

                <div className="quick-icon">
                  <CalendarDays size={27} />
                </div>

                <div>
                  <h3>Event Management</h3>
                  <p>
                    Create, edit and manage all your events.
                  </p>
                </div>

                <button onClick={() => navigate("/manage-events")}>
                  Manage Events
                  <ArrowRight size={17} />
                </button>

              </div>

              <div className="quick-card participants-card">

                <div className="quick-icon">
                  <Users size={27} />
                </div>

                <div>
                  <h3>Participants</h3>
                  <p>
                    View registrations and manage participant status.
                  </p>
                </div>

                <button onClick={() => navigate("/participants")}>
                  View Participants
                  <ArrowRight size={17} />
                </button>

              </div>

            </div>

          </section>

        </>

      ) : (

        /* USER DASHBOARD */
        <section className="quick-section">

          <div className="dashboard-section-heading">

            <div>
              <span className="section-eyebrow">
                YOUR ACCOUNT
              </span>

              <h2>Explore EventHub</h2>

              <p>
                Everything you need for your event experience.
              </p>
            </div>

          </div>

          <div className="quick-grid">

            <div className="quick-card events-card">

              <div className="quick-icon">
                <CalendarDays size={27} />
              </div>

              <h3>Explore Events</h3>

              <p>
                Discover exciting upcoming events.
              </p>

              <button onClick={() => navigate("/")}>
                Explore Now
                <ArrowRight size={17} />
              </button>

            </div>

            <div className="quick-card participants-card">

              <div className="quick-icon">
                <Ticket size={27} />
              </div>

              <h3>My Registrations</h3>

              <p>
                View your bookings and digital tickets.
              </p>

              <button onClick={() => navigate("/my-events")}>
                My Events
                <ArrowRight size={17} />
              </button>

            </div>

            <div className="quick-card scanner-card">

              <div className="quick-icon">
                <Users size={27} />
              </div>

              <h3>My Profile</h3>

              <p>
                Name: {user?.name || "User"}
                <br />
                Email: {user?.email || "Not available"}
              </p>

              <button onClick={handleLogout}>
                Logout
                <ArrowRight size={17} />
              </button>

            </div>

          </div>

        </section>
      )}

      {/* FOOTER */}
      <footer className="dashboard-footer">

        <p>
          © {new Date().getFullYear()} EventHub. All rights reserved.
        </p>

        <span>
          Made for better event experiences.
        </span>

      </footer>

    </main>
  );
}

export default Dashboard;
