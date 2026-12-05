import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  CalendarDays,
  Home,
  LayoutDashboard,
  CalendarCheck,
  Users,
  ScanLine,
  Ticket,
  Mail,
  Info,
  LogOut,
  Menu,
  X,
  UserCircle
} from "lucide-react";

export default function Sidebar({ user, setUser }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = React.useState(false);

  // SIDEBAR MENU ITEMS
  const navItems = [
    {
      label: "Home",
      path: "/",
      icon: Home
    },
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard
    },
    {
      label: "Manage Events",
      path: "/manage-events",
      icon: CalendarCheck
    },
    {
      label: "Participants",
      path: "/participants",
      icon: Users
    },
    {
      label: "QR Scanner",
      path: "/ticket-scanner",
      icon: ScanLine
    },
    {
      label: "My Events",
      path: "/my-events",
      icon: Ticket
    },
    {
      label: "Contact Us",
      path: "/contact",
      icon: Mail
    },
    {
      label: "About Us",
      path: "/about",
      icon: Info
    }
  ];

  // ACTIVE MENU
  const isActive = (path) => {
    if (path === "/") {
      return location.pathname === "/";
    }

    if (path === "/dashboard") {
      return location.pathname === "/dashboard";
    }

    return (
      location.pathname === path ||
      location.pathname.startsWith(`${path}/`)
    );
  };

  // CLOSE MOBILE SIDEBAR
  const closeMobileMenu = () => {
    setMobileOpen(false);
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");

    setUser(null);
    setMobileOpen(false);

    navigate("/login", { replace: true });
  };

  return (
    <>
      {/* MOBILE HEADER */}
      <header className="admin-mobile-header">
        <button
          type="button"
          className="admin-menu-toggle"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
        >
          {mobileOpen ? <X size={23} /> : <Menu size={23} />}
        </button>

        <Link
          to="/dashboard"
          className="admin-mobile-logo"
          onClick={closeMobileMenu}
        >
          <CalendarDays size={22} />

          <span>
            Event <b>Hub</b>
          </span>
        </Link>

        <UserCircle size={23} />
      </header>

      {/* MOBILE OVERLAY */}
      {mobileOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={closeMobileMenu}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`admin-sidebar ${
          mobileOpen ? "admin-sidebar-open" : ""
        }`}
      >
        {/* LOGO */}
        <Link
          to="/dashboard"
          className="admin-sidebar-logo"
          onClick={closeMobileMenu}
        >
          <CalendarDays size={27} />

          <span>
            Event <b>Hub</b>
          </span>
        </Link>

        {/* ADMIN PROFILE */}
        <div className="admin-sidebar-profile">
          <div className="admin-profile-icon">
            <UserCircle size={30} />
          </div>

          <div className="admin-profile-details">
            <strong>
              {user?.name || user?.full_name || "Admin"}
            </strong>

            <span>Administrator</span>
          </div>
        </div>

        {/* NAVIGATION */}
        <nav className="admin-sidebar-nav">
          <span className="admin-sidebar-heading">
            MAIN MENU
          </span>

          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`admin-sidebar-link ${
                  isActive(item.path) ? "active" : ""
                }`}
                onClick={closeMobileMenu}
              >
                <Icon size={19} />

                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* LOGOUT */}
        <div className="admin-sidebar-footer">
          <button
            type="button"
            className="admin-sidebar-logout"
            onClick={logout}
          >
            <LogOut size={19} />

            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}