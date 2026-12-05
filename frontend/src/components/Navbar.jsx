
import React from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  CalendarDays,
  Home,
  Info,
  LayoutDashboard,
  Ticket,
  Mail,
  LogOut
} from "lucide-react";

export default function Navbar({ user, setUser }) {
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");

    if (typeof setUser === "function") {
      setUser(null);
    }

    navigate("/login", { replace: true });
  };

  return (
    <header className="eh-navbar">
      <div className="eh-nav-container">

        {/* LOGO */}
        <Link to="/" className="eh-logo">
          <CalendarDays size={27} />
          <span>
            Event <b>Hub</b>
          </span>
        </Link>

        {/* NAVIGATION */}
        <nav className="eh-nav-links">

          <Link to="/" className="eh-nav-link">
            <Home size={17} />
            Home
          </Link>

          <Link to="/about" className="eh-nav-link">
            <Info size={17} />
            About Us
          </Link>

          {user && (
            <>
              <Link to="/dashboard" className="eh-nav-link">
                <LayoutDashboard size={17} />
                Dashboard
              </Link>

              <Link to="/my-events" className="eh-nav-link">
                <Ticket size={17} />
                My Events
              </Link>
            </>
          )}

          <Link to="/contact" className="eh-nav-link">
            <Mail size={17} />
            Contact Us
          </Link>

        </nav>

        {/* LOGIN / LOGOUT */}
        <div className="eh-nav-actions">

          {user ? (
            <>
              <span className="eh-username">
                {user.name || user.full_name || "User"}
              </span>

              <button
                type="button"
                className="eh-logout-btn"
                onClick={logout}
              >
                <LogOut size={17} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="eh-login-btn">
                Login
              </Link>

              <Link to="/register" className="eh-register-btn">
                Register
              </Link>
            </>
          )}

        </div>

      </div>
    </header>
  );
}
