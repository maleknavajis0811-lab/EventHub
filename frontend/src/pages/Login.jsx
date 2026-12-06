
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  CalendarDays,
  ArrowRight,
  ShieldCheck,
  Sparkles
} from "lucide-react";

import API from "../services/api.js";
import toast from "react-hot-toast";

export default function Login({ setUser }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.email.trim() || !form.password) {
      setError("Please enter email and password");
      return;
    }

    try {
      setLoading(true);

      localStorage.removeItem("token");

      const res = await API.post("/auth/login", {
        email: form.email.trim().toLowerCase(),
        password: form.password
      });

      const token =
        res.data?.token ||
        res.data?.accessToken ||
        res.data?.data?.token;

      const user =
        res.data?.user ||
        res.data?.data?.user;

      if (!token || !user || typeof token !== "string") {
        throw new Error("Invalid authentication response from server");
      }

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      if (typeof setUser === "function") {
        setUser(user);
      }

      toast.success("Welcome back to EventHub!");

      // Login success thay pachi Home Page open thase
      navigate("/", {
        replace: true
      });

    } catch (err) {
      console.error("Login Error:", err);

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      if (typeof setUser === "function") {
        setUser(null);
      }

      const message =
        err.response?.data?.message ||
        err.message ||
        "Login failed. Please try again.";

      setError(message);
      toast.error(message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="eh-auth-page">

      <div className="eh-orb eh-orb-one"></div>
      <div className="eh-orb eh-orb-two"></div>

      <div className="eh-auth-layout">

        {/* LEFT BRAND SECTION */}
        <section className="eh-auth-hero">

          <Link to="/" className="eh-brand">
            <span className="eh-brand-icon">
              <CalendarDays size={27} />
            </span>

            <span>
              Event<span className="eh-brand-highlight">Hub</span>
            </span>
          </Link>

          <div className="eh-hero-content">

            <span className="eh-hero-tag">
              <Sparkles size={15} />
              YOUR EVENTS. YOUR MOMENTS.
            </span>

            <h1>
              Every Event
              <br />
              Starts With
              <br />
              <span>A Great Experience.</span>
            </h1>

            <p>
              Discover exciting events, connect with amazing people
              and create unforgettable memories with EventHub.
            </p>

            <div className="eh-hero-features">

              <div>
                <span className="eh-feature-icon">
                  <CalendarDays size={19} />
                </span>
                <span>Discover Events</span>
              </div>

              <div>
                <span className="eh-feature-icon">
                  <ShieldCheck size={19} />
                </span>
                <span>Secure Registration</span>
              </div>

            </div>

          </div>

          <div className="eh-hero-footer">
            © 2026 EventHub. All rights reserved.
          </div>

        </section>

        {/* LOGIN FORM */}
        <section className="eh-form-section">

          <div className="eh-auth-card">

            <div className="eh-mobile-brand">
              <CalendarDays size={23} />
              <span>Event<span>Hub</span></span>
            </div>

            <div className="eh-form-heading">

              <span className="eh-form-eyebrow">
                WELCOME BACK
              </span>

              <h2>Login to EventHub</h2>

              <p>
                Sign in to continue your event journey.
              </p>

            </div>

            {error && (
              <div className="eh-error-message">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>

              {/* EMAIL */}
              <div className="eh-field">

                <label htmlFor="login-email">
                  Email Address
                </label>

                <div className="eh-input-wrap">
                  <Mail size={19} />

                  <input
                    type="email"
                    id="login-email"
                    name="email"
                    placeholder="Enter your email"
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>

              </div>

              {/* PASSWORD */}
              <div className="eh-field">

                <label htmlFor="login-password">
                  Password
                </label>

                <div className="eh-input-wrap">
                  <Lock size={19} />

                  <input
                    type={showPassword ? "text" : "password"}
                    id="login-password"
                    name="password"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange}
                    required
                  />

                  <button
                    type="button"
                    className="eh-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>

                </div>

              </div>

              {/* FORGOT PASSWORD */}
              <div className="forgot-password-link">
                <Link to="/forgot-password">
                  Forgot Password?
                </Link>
              </div>

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                className="eh-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="eh-spinner"></span>
                    Signing in...
                  </>
                ) : (
                  <>
                    Login to Account
                    <ArrowRight size={19} />
                  </>
                )}
              </button>

            </form>

            <div className="eh-secure-note">
              <ShieldCheck size={17} />
              Your account is protected with secure authentication.
            </div>

            <div className="eh-auth-divider">
              <span></span>
              <small>NEW TO EVENTHUB?</small>
              <span></span>
            </div>

            <p className="eh-auth-switch">
              Don't have an account?
              <Link to="/register"> Create Account</Link>
            </p>

            <div className="eh-card-brand">
              <CalendarDays size={18} />
              <span>EventHub</span>
              <span className="eh-brand-dot">●</span>
              <small>Discover. Connect. Celebrate.</small>
            </div>

          </div>

        </section>

      </div>
    </div>
  );
}
