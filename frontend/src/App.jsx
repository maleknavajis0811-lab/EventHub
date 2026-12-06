
import { useState, useEffect } from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

// Components
import Navbar from "./components/Navbar.jsx";
import Sidebar from "./components/Sidebar.jsx";

// Pages
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import EventDetails from "./pages/EventDetails.jsx";
import MyEvents from "./pages/MyEvents.jsx";
import EventForm from "./pages/EventForm.jsx";
import ManageEvents from "./pages/ManageEvents.jsx";
import Participants from "./pages/Participants.jsx";
import Ticket from "./pages/Ticket.jsx";
import TicketScanner from "./pages/TicketScanner.jsx";
import Contact from "./pages/Contact.jsx";
import About from "./pages/About.jsx";
import Registration from "./pages/Registration.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";

// =====================================
// GLOBAL WHITE BACKGROUND
// =====================================

function WhiteBackground() {
  useEffect(() => {
    document.body.style.backgroundColor = "#ffffff";
    document.documentElement.style.backgroundColor = "#ffffff";

    const root = document.getElementById("root");

    if (root) {
      root.style.backgroundColor = "#ffffff";
      root.style.minHeight = "100vh";
    }

    return () => {
      document.body.style.backgroundColor = "";
      document.documentElement.style.backgroundColor = "";

      if (root) {
        root.style.backgroundColor = "";
        root.style.minHeight = "";
      }
    };
  }, []);

  return null;
}

// =====================================
// SCROLL TO TOP COMPONENT
// =====================================

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant"
    });
  }, [pathname]);

  return null;
}

// =====================================
// PROTECTED ROUTE
// =====================================

function ProtectedRoute({ user, children, admin = false }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (admin && user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children || <Outlet />;
}

// =====================================
// ADMIN LAYOUT
// =====================================

function AdminLayout({ user, setUser, children }) {
  return (
    <div
      className="admin-layout"
      style={{
        backgroundColor: "#ffffff",
        minHeight: "100vh"
      }}
    >
      <Sidebar
        user={user}
        setUser={setUser}
      />

      <main
        className="admin-main-content"
        style={{
          backgroundColor: "#ffffff",
          minHeight: "100vh"
        }}
      >
        {children || <Outlet />}
      </main>
    </div>
  );
}

// =====================================
// USER LAYOUT
// =====================================

function UserLayout({ user, setUser, children }) {
  return (
    <div
      className="user-layout"
      style={{
        backgroundColor: "#ffffff",
        minHeight: "100vh",
        color: "#222222"
      }}
    >
      <Navbar
        user={user}
        setUser={setUser}
      />

      <main
        className="user-main-content"
        style={{
          backgroundColor: "#ffffff",
          minHeight: "100vh",
          color: "#222222"
        }}
      >
        {children || <Outlet />}
      </main>
    </div>
  );
}

// =====================================
// MAIN APP CONTENT
// =====================================

function AppContent() {
  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("user");

      return storedUser
        ? JSON.parse(storedUser)
        : null;

    } catch (error) {
      console.error("User Data Error:", error);

      localStorage.removeItem("user");

      return null;
    }
  });

  const isAdmin = user?.role === "admin";

  return (
    <>
      <WhiteBackground />

      <ScrollToTop />

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000
        }}
      />

      <Routes>

        {/* =====================================
            HOME PAGE
        ===================================== */}

        <Route
          path="/"
          element={
            isAdmin ? (
              <ProtectedRoute user={user} admin>
                <AdminLayout user={user} setUser={setUser}>
                  <Home />
                </AdminLayout>
              </ProtectedRoute>
            ) : (
              <UserLayout user={user} setUser={setUser}>
                <Home />
              </UserLayout>
            )
          }
        />

        {/* =====================================
            LOGIN
        ===================================== */}

        <Route
          path="/login"
          element={
            <Login setUser={setUser} />
          }
        />

        {/* =====================================
            REGISTER
        ===================================== */}

        <Route
          path="/register"
          element={
            <Register setUser={setUser} />
          }
        />

        {/* =====================================
            FORGOT PASSWORD
        ===================================== */}

        <Route
          path="/forgot-password"
          element={
            <ForgotPassword />
          }
        />

        {/* =====================================
            USER + ADMIN DASHBOARD
        ===================================== */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute user={user}>
              {isAdmin ? (
                <AdminLayout user={user} setUser={setUser}>
                  <Dashboard
                    user={user}
                    setUser={setUser}
                  />
                </AdminLayout>
              ) : (
                <UserLayout user={user} setUser={setUser}>
                  <Dashboard
                    user={user}
                    setUser={setUser}
                  />
                </UserLayout>
              )}
            </ProtectedRoute>
          }
        />

        {/* =====================================
            ABOUT US
        ===================================== */}

        <Route
          path="/about"
          element={
            isAdmin ? (
              <ProtectedRoute user={user} admin>
                <AdminLayout user={user} setUser={setUser}>
                  <About />
                </AdminLayout>
              </ProtectedRoute>
            ) : (
              <UserLayout user={user} setUser={setUser}>
                <About />
              </UserLayout>
            )
          }
        />

        {/* =====================================
            CONTACT US
        ===================================== */}

        <Route
          path="/contact"
          element={
            isAdmin ? (
              <ProtectedRoute user={user} admin>
                <AdminLayout user={user} setUser={setUser}>
                  <Contact />
                </AdminLayout>
              </ProtectedRoute>
            ) : (
              <UserLayout user={user} setUser={setUser}>
                <Contact />
              </UserLayout>
            )
          }
        />

        {/* =====================================
            EVENT DETAILS
        ===================================== */}

        <Route
          path="/event/:id"
          element={
            <UserLayout user={user} setUser={setUser}>
              <EventDetails user={user} />
            </UserLayout>
          }
        />

        {/* =====================================
            EVENT REGISTRATION
        ===================================== */}

        <Route
          path="/register-event/:id"
          element={
            <ProtectedRoute user={user}>
              <UserLayout user={user} setUser={setUser}>
                <Registration user={user} />
              </UserLayout>
            </ProtectedRoute>
          }
        />

        {/* =====================================
            MY EVENTS
        ===================================== */}

        <Route
          path="/my-events"
          element={
            <ProtectedRoute user={user}>
              {isAdmin ? (
                <AdminLayout user={user} setUser={setUser}>
                  <MyEvents user={user} />
                </AdminLayout>
              ) : (
                <UserLayout user={user} setUser={setUser}>
                  <MyEvents user={user} />
                </UserLayout>
              )}
            </ProtectedRoute>
          }
        />

        {/* =====================================
            ADMIN ONLY ROUTES
        ===================================== */}

        <Route
          element={
            <ProtectedRoute user={user} admin>
              <AdminLayout user={user} setUser={setUser} />
            </ProtectedRoute>
          }
        >
          <Route
            path="/add-event"
            element={<EventForm />}
          />

          <Route
            path="/edit-event/:id"
            element={<EventForm />}
          />

          <Route
            path="/manage-events"
            element={<ManageEvents />}
          />

          <Route
            path="/participants"
            element={<Participants />}
          />

          <Route
            path="/ticket-scanner"
            element={<TicketScanner />}
          />
        </Route>

        {/* =====================================
            DIGITAL TICKET
        ===================================== */}

        <Route
          path="/ticket/:id"
          element={
            <ProtectedRoute user={user}>
              <UserLayout user={user} setUser={setUser}>
                <Ticket />
              </UserLayout>
            </ProtectedRoute>
          }
        />

        {/* =====================================
            404 PAGE
        ===================================== */}

        <Route
          path="*"
          element={
            <Navigate to="/" replace />
          }
        />

      </Routes>
    </>
  );
}

// =====================================
// MAIN ROUTER
// =====================================

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
