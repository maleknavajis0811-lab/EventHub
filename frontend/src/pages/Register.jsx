
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CalendarDays,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Phone
} from "lucide-react";

import API from "../services/api.js";
import toast from "react-hot-toast";

export default function Register({ setUser }) {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: ""
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: name === "phone"
        ? value.replace(/\D/g, "").slice(0, 15)
        : value
    }));
  };

  const passwordChecks = [
    {
      label: "At least 8 characters",
      valid: formData.password.length >= 8
    },
    {
      label: "One uppercase letter",
      valid: /[A-Z]/.test(formData.password)
    },
    {
      label: "One lowercase letter",
      valid: /[a-z]/.test(formData.password)
    },
    {
      label: "One number",
      valid: /[0-9]/.test(formData.password)
    }
  ];

  const validateForm = () => {
    const {
      name,
      email,
      phone,
      password,
      confirmPassword
    } = formData;

    if (
      !name.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password ||
      !confirmPassword
    ) {
      toast.error("Please fill all fields");
      return false;
    }

    if (name.trim().length < 2 || name.trim().length > 100) {
      toast.error("Name must contain 2 to 100 characters");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      toast.error("Please enter a valid email address");
      return false;
    }

    if (!/^[0-9]{10,15}$/.test(phone)) {
      toast.error("Mobile number must contain 10 to 15 digits");
      return false;
    }

    if (password.length < 8) {
      toast.error("Password must contain at least 8 characters");
      return false;
    }

    if (!/[A-Z]/.test(password)) {
      toast.error("Add at least one uppercase letter");
      return false;
    }

    if (!/[a-z]/.test(password)) {
      toast.error("Add at least one lowercase letter");
      return false;
    }

    if (!/[0-9]/.test(password)) {
      toast.error("Add at least one number");
      return false;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setLoading(true);

      const response = await API.post("/auth/register", {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone,
        password: formData.password
      });

      const data = response.data;

      const token =
        data?.token ||
        data?.accessToken ||
        data?.data?.token;

      const user =
        data?.user ||
        data?.data?.user;

      if (token && user) {

        localStorage.setItem("token", token);

        localStorage.setItem(
          "user",
          JSON.stringify(user)
        );

        if (typeof setUser === "function") {
          setUser(user);
        }

        toast.success("Welcome to EventHub! Account created successfully.");

        navigate("/dashboard", {
          replace: true
        });

      } else {

        toast.success(
          data?.message || "Registration successful! Please login."
        );

        navigate("/login", {
          replace: true
        });

      }

    } catch (error) {

      console.error("Registration Error:", error);

      const status = error.response?.status;

      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Registration failed. Please try again.";

      if (status === 409) {
        toast.error("Email already registered. Please login.");
      } else {
        toast.error(message);
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="eh-auth-page eh-register-page">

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
              JOIN OUR COMMUNITY
            </span>

            <h1>
              Your Next
              <br />
              Great Memory
              <br />
              <span>Starts Here.</span>
            </h1>

            <p>
              Create your EventHub account and explore incredible
              experiences, exciting events and unforgettable moments.
            </p>

            <div className="eh-hero-features">

              <div>
                <span className="eh-feature-icon">
                  <CalendarDays size={19} />
                </span>
                <span>Explore Amazing Events</span>
              </div>

              <div>
                <span className="eh-feature-icon">
                  <ShieldCheck size={19} />
                </span>
                <span>Secure User Account</span>
              </div>

            </div>

          </div>

          <div className="eh-hero-footer">
            © 2026 EventHub. All rights reserved.
          </div>

        </section>

        {/* REGISTER FORM */}
        <section className="eh-form-section">

          <div className="eh-auth-card eh-register-card">

            <div className="eh-mobile-brand">
              <CalendarDays size={23} />
              <span>Event<span>Hub</span></span>
            </div>

            <div className="eh-form-heading">

              <span className="eh-form-eyebrow">
                CREATE YOUR ACCOUNT
              </span>

              <h2>Join EventHub</h2>

              <p>
                Sign up today and start discovering amazing events.
              </p>

            </div>

            <form onSubmit={handleSubmit} noValidate>

              {/* FULL NAME */}
              <div className="eh-field">

                <label htmlFor="register-name">
                  Full Name
                </label>

                <div className="eh-input-wrap">
                  <User size={19} />

                  <input
                    type="text"
                    id="register-name"
                    name="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    autoComplete="name"
                    maxLength={100}
                    required
                  />
                </div>

              </div>

              {/* EMAIL */}
              <div className="eh-field">

                <label htmlFor="register-email">
                  Email Address
                </label>

                <div className="eh-input-wrap">
                  <Mail size={19} />

                  <input
                    type="email"
                    id="register-email"
                    name="email"
                    placeholder="Enter your email address"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>

              </div>

              {/* MOBILE NUMBER */}
              <div className="eh-field">

                <label htmlFor="register-phone">
                  Mobile Number
                </label>

                <div className="eh-input-wrap">
                  <Phone size={19} />

                  <input
                    type="tel"
                    id="register-phone"
                    name="phone"
                    placeholder="Enter your mobile number"
                    value={formData.phone}
                    onChange={handleChange}
                    autoComplete="tel"
                    inputMode="numeric"
                    maxLength={15}
                    required
                  />
                </div>

                <small className="eh-field-hint">
                  Enter 10 to 15 digits without spaces.
                </small>

              </div>

              {/* PASSWORD */}
              <div className="eh-field">

                <label htmlFor="register-password">
                  Password
                </label>

                <div className="eh-input-wrap">
                  <Lock size={19} />

                  <input
                    type={showPassword ? "text" : "password"}
                    id="register-password"
                    name="password"
                    placeholder="Create a strong password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="eh-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>

                </div>

                <div className="eh-password-requirements">

                  {passwordChecks.map((item, index) => (
                    <div
                      key={index}
                      className={
                        item.valid
                          ? "eh-requirement valid"
                          : "eh-requirement"
                      }
                    >
                      <span>{item.valid ? "✓" : "○"}</span>
                      {item.label}
                    </div>
                  ))}

                </div>

              </div>

              {/* CONFIRM PASSWORD */}
              <div className="eh-field">

                <label htmlFor="register-confirm-password">
                  Confirm Password
                </label>

                <div className="eh-input-wrap">
                  <Lock size={19} />

                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="register-confirm-password"
                    name="confirmPassword"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="eh-eye-btn"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>

                </div>

                {formData.confirmPassword && (
                  <div
                    className={
                      formData.password === formData.confirmPassword
                        ? "eh-password-match success"
                        : "eh-password-match error"
                    }
                  >
                    {formData.password === formData.confirmPassword
                      ? "✓ Passwords match"
                      : "✕ Passwords do not match"}
                  </div>
                )}

              </div>

              {/* SECURITY */}
              <div className="eh-secure-note">
                <ShieldCheck size={17} />
                Your personal information is securely protected.
              </div>

              {/* SUBMIT */}
              <button
                type="submit"
                className="eh-submit-btn"
                disabled={loading}
              >

                {loading ? (
                  <>
                    <span className="eh-spinner"></span>
                    Creating Account...
                  </>
                ) : (
                  <>
                    Create My Account
                    <ArrowRight size={19} />
                  </>
                )}

              </button>

            </form>

            <div className="eh-auth-divider">
              <span></span>
              <small>ALREADY A MEMBER?</small>
              <span></span>
            </div>

            <p className="eh-auth-switch">
              Already have an account?
              <Link to="/login"> Login Here</Link>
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
