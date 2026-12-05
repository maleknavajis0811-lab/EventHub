
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound
} from "lucide-react";

import API from "../services/api.js";
import toast from "react-hot-toast";

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");

  const [resetToken, setResetToken] = useState("");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);

  // STEP 1: SEND OTP

  const handleSendOTP = async (e) => {
    e.preventDefault();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error("Enter a valid email address");
      return;
    }

    try {
      setLoading(true);

      const res = await API.post("/password/forgot", {
        email: email.trim().toLowerCase()
      });

      toast.success(res.data.message);

      setStep(2);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to send OTP"
      );
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: VERIFY OTP

  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      toast.error("Enter valid 6-digit OTP");
      return;
    }

    try {
      setLoading(true);

      const res = await API.post("/password/verify-otp", {
        email: email.trim().toLowerCase(),
        otp
      });

      setResetToken(res.data.resetToken);

      toast.success("OTP verified successfully!");

      setStep(3);

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "OTP verification failed"
      );
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: RESET PASSWORD

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (password.length < 8) {
      toast.error("Password must contain at least 8 characters");
      return;
    }

    if (!/[A-Z]/.test(password)) {
      toast.error("Add one uppercase letter");
      return;
    }

    if (!/[a-z]/.test(password)) {
      toast.error("Add one lowercase letter");
      return;
    }

    if (!/[0-9]/.test(password)) {
      toast.error("Add one number");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    try {
      setLoading(true);

      const res = await API.post("/password/reset", {
        email: email.trim().toLowerCase(),
        resetToken,
        newPassword: password
      });

      toast.success(res.data.message);

      navigate("/login", {
        replace: true
      });

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to reset password"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card forgot-card">

        <div className="forgot-icon">
          {step === 1 && <Mail size={27} />}
          {step === 2 && <ShieldCheck size={27} />}
          {step === 3 && <KeyRound size={27} />}
        </div>

        <span className="eyebrow">
          EVENTHUB SECURITY
        </span>

        <h2>
          {step === 1 && "Forgot Password?"}
          {step === 2 && "Verify Your OTP"}
          {step === 3 && "Create New Password"}
        </h2>

        <p>
          {step === 1 &&
            "Enter your registered email address to receive a password reset OTP."}

          {step === 2 &&
            `We have sent a 6-digit OTP to ${email}. Check your inbox.`}

          {step === 3 &&
            "Create a strong new password for your EventHub account."}
        </p>

        <div className="forgot-progress">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className={
                step >= item
                  ? "progress-step active"
                  : "progress-step"
              }
            />
          ))}
        </div>

        {step === 1 && (
          <form onSubmit={handleSendOTP}>

            <label>Email Address</label>

            <div className="auth-input-wrapper">
              <Mail size={19} />

              <input
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary full-btn"
              disabled={loading}
            >
              {loading ? "Sending OTP..." : "Send OTP"}
              {!loading && <ArrowRight size={18} />}
            </button>

          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleVerifyOTP}>

            <label>Enter 6 Digit OTP</label>

            <div className="auth-input-wrapper">
              <ShieldCheck size={19} />

              <input
                type="text"
                inputMode="numeric"
                placeholder="Enter OTP"
                maxLength={6}
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, ""))
                }
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary full-btn"
              disabled={loading}
            >
              {loading ? "Verifying..." : "Verify OTP"}
              {!loading && <ArrowRight size={18} />}
            </button>

            <button
              type="button"
              className="forgot-back-btn"
              onClick={() => {
                setStep(1);
                setOtp("");
              }}
            >
              Change Email Address
            </button>

          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleResetPassword}>

            <label>New Password</label>

            <div className="auth-input-wrapper">
              <Lock size={19} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Create new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <label>Confirm New Password</label>

            <div className="auth-input-wrapper">
              <Lock size={19} />

              <input
                type={showConfirm ? "text" : "password"}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirm(!showConfirm)}
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <p className="forgot-password-hint">
              Minimum 8 characters, one uppercase, one lowercase
              and one number.
            </p>

            <button
              type="submit"
              className="btn btn-primary full-btn"
              disabled={loading}
            >
              {loading ? "Updating Password..." : "Reset Password"}
              {!loading && <ArrowRight size={18} />}
            </button>

          </form>
        )}

        <div className="forgot-footer">
          <Link to="/login">
            <ArrowLeft size={16} />
            Back to Login
          </Link>
        </div>

        <div className="register-brand">
          <span>
            Event <b>Hub</b>
          </span>
        </div>

      </div>
    </div>
  );
}
