
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import API from "../services/api";
import toast from "react-hot-toast";

import {
  CalendarDays,
  Clock3,
  MapPin,
  Ticket,
  CreditCard,
  User,
  Mail,
  Phone,
  ArrowLeft,
  ShieldCheck,
  Image as ImageIcon
} from "lucide-react";

const SERVER_URL = (
  API.defaults.baseURL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "").replace(/\/$/, "");

const getImageUrl = (image) => {
  if (!image || typeof image !== "string") return "";

  const value = image.trim();

  if (!value) return "";

  if (/^(https?:\/\/|blob:|data:)/i.test(value)) {
    return value;
  }

  const normalized = value.replace(/\\/g, "/");
  const uploadsIndex = normalized.toLowerCase().lastIndexOf("/uploads/");

  if (uploadsIndex !== -1) {
    return SERVER_URL + normalized.substring(uploadsIndex);
  }

  if (normalized.toLowerCase().startsWith("uploads/")) {
    return `${SERVER_URL}/${normalized}`;
  }

  if (normalized.startsWith("/")) {
    return `${SERVER_URL}${normalized}`;
  }

  return `${SERVER_URL}/uploads/${normalized}`;
};

export default function Registration({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [imageError, setImageError] = useState(false);

  const [formData, setFormData] = useState({
    full_name: user?.name || user?.full_name || "",
    email: user?.email || "",
    phone: "",
    payment_method: "UPI"
  });

  useEffect(() => {
    let active = true;

    const fetchEvent = async () => {
      try {
        setLoading(true);
        setImageError(false);

        if (!id || !Number.isInteger(Number(id)) || Number(id) <= 0) {
          throw new Error("Invalid Event ID");
        }

        const response = await API.get(`/events/${id}`);

        const data =
          response.data?.event ||
          response.data?.data?.event ||
          response.data?.data ||
          response.data;

        if (!data || !(data.id || data.event_id)) {
          throw new Error("Event not found");
        }

        if (active) {
          setEvent(data);
          console.log("Registration Event:", data);
          console.log("Event Image URL:", getImageUrl(data.image));
        }
      } catch (error) {
        console.error("Registration Event Error:", error);

        if (active) {
          toast.error(
            error.response?.data?.message ||
            error.message ||
            "Unable to load event"
          );
          setEvent(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchEvent();

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      full_name: user?.name || user?.full_name || prev.full_name,
      email: user?.email || prev.email
    }));
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePayment = async (e) => {
    e.preventDefault();

    if (paying) return;

    const token = localStorage.getItem("token");

    if (!token || !user) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }

    const fullName = formData.full_name.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();

    if (!fullName || !email || !phone) {
      toast.error("Please fill all details");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }

    const cleanPhone = phone.replace(/[\s()-]/g, "");

    if (!/^\+?\d{7,15}$/.test(cleanPhone)) {
      toast.error("Please enter a valid phone number");
      return;
    }

    try {
      setPaying(true);

      const payload = {
        full_name: fullName,
        email,
        phone: cleanPhone,
        payment_method: formData.payment_method
      };

      const response = await API.post(
        `/registrations/${id}/checkout`,
        payload
      );

      if (response.data?.success) {
        toast.success("Demo Payment Successful!");

        navigate("/my-events", {
          state: {
            paymentSuccess: true,
            transactionId:
              response.data.payment?.transaction_id
          }
        });
      } else {
        toast.error(
          response.data?.message || "Payment was not successful"
        );
      }
    } catch (error) {
      console.error("Payment Error:", error.response?.data || error);

      toast.error(
        error.response?.data?.message ||
        "Payment failed. Please try again."
      );
    } finally {
      setPaying(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date not available";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return "Date not available";
    }

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "UTC"
    });
  };

  const formatPrice = (price) => {
    const amount = Number(price ?? 0);

    if (!Number.isFinite(amount) || amount < 0) {
      return "Price unavailable";
    }

    if (amount === 0) return "Free";

    return `₹${amount.toFixed(2)}`;
  };

  const inputStyle = {
    width: "100%",
    padding: "13px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    marginTop: "7px",
    marginBottom: "18px",
    boxSizing: "border-box",
    fontSize: "15px"
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "80px" }}>
        <h2>Loading Registration...</h2>
      </div>
    );
  }

  if (!event) {
    return (
      <div style={{ textAlign: "center", padding: "80px" }}>
        <h2>Event Not Found</h2>
        <button onClick={() => navigate("/")}>
          Back to Home
        </button>
      </div>
    );
  }

  const price = Number(event.ticket_price ?? 0);
  const imageURL = getImageUrl(event.image);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f5f3fa",
        padding: "35px 15px"
      }}
    >
      <div style={{ maxWidth: "1050px", margin: "auto" }}>

        <button
          onClick={() => navigate(`/event/${id}`)}
          style={{
            border: "none",
            background: "transparent",
            cursor: "pointer",
            marginBottom: "20px",
            display: "flex",
            gap: "8px",
            alignItems: "center"
          }}
        >
          <ArrowLeft size={18} />
          Back to Event
        </button>

        <h1 style={{ color: "#21143f" }}>
          Event Registration
        </h1>

        <p style={{ color: "#777", marginBottom: "30px" }}>
          Complete your details and make a demo payment.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "25px",
            alignItems: "start"
          }}
        >

          {/* REGISTRATION FORM */}

          <form
            onSubmit={handlePayment}
            style={{
              background: "#fff",
              padding: "28px",
              borderRadius: "15px",
              boxShadow: "0 4px 20px rgba(0,0,0,0.06)"
            }}
          >
            <h2 style={{ color: "#21143f" }}>
              <User size={21} /> Registration Details
            </h2>

            <label>Full Name</label>
            <input
              style={inputStyle}
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />

            <label>Email Address</label>
            <input
              style={inputStyle}
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />

            <label>Phone Number</label>
            <input
              style={inputStyle}
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter phone number"
              maxLength="16"
              required
            />

            <h2 style={{ color: "#21143f" }}>
              <CreditCard size={21} /> Payment Method
            </h2>

            <label>Select Payment Method</label>

            <select
              name="payment_method"
              value={formData.payment_method}
              onChange={handleChange}
              style={inputStyle}
              required
            >
              <option value="UPI">UPI</option>
              <option value="CARD">Credit / Debit Card</option>
              <option value="NETBANKING">Net Banking</option>
              <option value="WALLET">Wallet</option>
            </select>

            <div
              style={{
                padding: "14px",
                background: "#f0ebff",
                borderRadius: "9px",
                marginBottom: "20px",
                color: "#5533a3"
              }}
            >
              <ShieldCheck size={20} />

              <p style={{ margin: "5px 0" }}>
                Demo Payment Mode
              </p>

              <small>
                This is a simulated payment. No real money
                will be deducted.
              </small>
            </div>

            <button
              type="submit"
              disabled={paying}
              style={{
                width: "100%",
                padding: "15px",
                background: paying ? "#999" : "#7042c7",
                color: "#fff",
                border: "none",
                borderRadius: "9px",
                fontSize: "16px",
                fontWeight: "bold",
                cursor: paying ? "not-allowed" : "pointer"
              }}
            >
              {paying
                ? "Processing Demo Payment..."
                : `Pay ${formatPrice(price)} & Register`}
            </button>
          </form>

          {/* EVENT SUMMARY */}

          <div
            style={{
              background: "#fff",
              padding: "25px",
              borderRadius: "15px",
              boxShadow: "0 4px 20px rgba(0,0,0,0.06)"
            }}
          >
            <div style={{ marginBottom: "18px" }}>
              {imageURL && !imageError ? (
                <img
                  src={imageURL}
                  alt={event.title || "Event"}
                  style={{
                    width: "100%",
                    height: "190px",
                    objectFit: "cover",
                    borderRadius: "10px"
                  }}
                  onError={() => {
                    console.error("Registration image failed:", imageURL);
                    setImageError(true);
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "100%",
                    height: "190px",
                    background: "#f0ebff",
                    borderRadius: "10px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "column",
                    color: "#7042c7"
                  }}
                >
                  <ImageIcon size={45} />
                  <p>Event Image Not Available</p>
                </div>
              )}
            </div>

            <h2 style={{ color: "#21143f" }}>
              {event.title}
            </h2>

            <p style={{ color: "#777" }}>
              {event.description}
            </p>

            <hr />

            <p>
              <CalendarDays size={17} />
              {" "}{formatDate(event.date)}
            </p>

            <p>
              <Clock3 size={17} />
              {" "}{event.time || "Time not available"}
            </p>

            <p>
              <MapPin size={17} />
              {" "}{event.venue || event.location || "Venue not specified"}
            </p>

            <hr />

            <h3>Payment Summary</h3>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                margin: "15px 0"
              }}
            >
              <span>Ticket Price</span>
              <strong>{formatPrice(price)}</strong>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                borderTop: "1px solid #ddd",
                paddingTop: "15px",
                fontSize: "20px",
                color: "#7042c7"
              }}
            >
              <strong>Total Amount</strong>
              <strong>{formatPrice(price)}</strong>
            </div>

            <p
              style={{
                color: "#777",
                fontSize: "12px",
                marginTop: "20px"
              }}
            >
              <Ticket size={16} />
              {" "}Your registration will be confirmed
              after successful demo payment.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
