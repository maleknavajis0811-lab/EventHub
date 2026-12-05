
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../services/api";
import toast from "react-hot-toast";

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

  // Handle stored Windows paths and uploads paths.
  const uploadsIndex = normalized.toLowerCase().lastIndexOf("/uploads/");

  if (uploadsIndex !== -1) {
    return `${SERVER_URL}${normalized.substring(uploadsIndex)}`;
  }

  if (normalized.toLowerCase().startsWith("uploads/")) {
    return `${SERVER_URL}/${normalized}`;
  }

  if (normalized.startsWith("/")) {
    return `${SERVER_URL}${normalized}`;
  }

  return `${SERVER_URL}/uploads/${normalized}`;
};

export default function EventForm() {
  const navigate = useNavigate();
  const { id, eventId } = useParams();

  const rawId = id ?? eventId;
  const isEditRoute = rawId !== undefined;

  const eventIdValue =
    rawId && rawId !== "undefined" && rawId !== "null"
      ? rawId
      : null;

  const [formData, setFormData] = useState({
    title: "",
    category: "",
    description: "",
    date: "",
    time: "",
    venue: "",
    capacity: "100",
    ticket_price: ""
  });

  const [imagePreview, setImagePreview] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [removeImageFlag, setRemoveImageFlag] = useState(false);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditRoute);

  useEffect(() => {
    let cancelled = false;

    const loadEvent = async () => {
      if (!isEditRoute) {
        setFetching(false);
        return;
      }

      if (
        !eventIdValue ||
        !Number.isInteger(Number(eventIdValue)) ||
        Number(eventIdValue) <= 0
      ) {
        toast.error("Invalid Event ID");
        navigate("/manage-events", { replace: true });
        return;
      }

      try {
        setFetching(true);

        const response = await API.get(`/events/${eventIdValue}`);

        const event =
          response.data?.event ||
          response.data?.data?.event ||
          response.data?.data ||
          response.data;

        if (!event || !(event.id || event.event_id)) {
          throw new Error("Event not found");
        }

        if (cancelled) return;

        setFormData({
          title: event.title || "",
          category: event.category || "",
          description: event.description || "",
          date: event.date ? String(event.date).slice(0, 10) : "",
          time: event.time ? String(event.time).slice(0, 5) : "",
          venue: event.venue || event.location || "",
          capacity: String(event.capacity ?? 100),
          ticket_price:
            event.ticket_price !== null &&
            event.ticket_price !== undefined
              ? String(event.ticket_price)
              : ""
        });

        setImagePreview(getImageUrl(event.image));
      } catch (error) {
        console.error("Load Event Error:", error);

        if (!cancelled) {
          toast.error(
            error.response?.data?.message || "Unable to load event"
          );
          navigate("/manage-events", { replace: true });
        }
      } finally {
        if (!cancelled) setFetching(false);
      }
    };

    loadEvent();

    return () => {
      cancelled = true;
    };
  }, [eventIdValue, isEditRoute, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif"
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Only JPG, PNG, WEBP and GIF are allowed");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB");
      e.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImageFlag(false);

    toast.success("Image selected successfully");
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview("");
    setRemoveImageFlag(true);

    const fileInput = document.getElementById("event-image-input");
    if (fileInput) fileInput.value = "";

    toast.success("Image removed");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (isEditRoute && !eventIdValue) {
      toast.error("Invalid Event ID");
      return;
    }

    const ticketPrice = Number(formData.ticket_price);
    const capacity = Number(formData.capacity);

    if (
      formData.ticket_price.trim() === "" ||
      !Number.isFinite(ticketPrice) ||
      ticketPrice < 0
    ) {
      toast.error("Please enter a valid ticket price");
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 1) {
      toast.error("Please enter a valid capacity");
      return;
    }

    try {
      setLoading(true);

      const payload = new FormData();

      payload.append("title", formData.title.trim());
      payload.append("category", formData.category);
      payload.append("description", formData.description.trim());
      payload.append("date", formData.date);
      payload.append("time", formData.time);
      payload.append("venue", formData.venue.trim());
      payload.append("capacity", String(capacity));
      payload.append("ticket_price", String(ticketPrice));

      if (imageFile) {
        payload.append("image", imageFile);
      }

      if (removeImageFlag) {
        payload.append("removeImage", "true");
      }

      const config = {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      };

      if (isEditRoute) {
        await API.put(`/events/${eventIdValue}`, payload, config);
      } else {
        await API.post("/events", payload, config);
      }

      toast.success(
        isEditRoute
          ? "Event updated successfully!"
          : "Event created successfully!"
      );

      navigate("/manage-events");
    } catch (error) {
      console.error("Event Save Error:", error.response?.data || error);

      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Unable to save event"
      );
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <h2 style={{ textAlign: "center", padding: "50px" }}>
        Loading Event...
      </h2>
    );
  }

  const inputStyle = {
    width: "100%",
    padding: "12px",
    marginBottom: "16px",
    border: "1px solid #ccc",
    borderRadius: "8px",
    boxSizing: "border-box"
  };

  return (
    <div
      style={{
        maxWidth: "700px",
        margin: "40px auto",
        padding: "30px",
        background: "#fff",
        color: "#222",
        borderRadius: "15px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.1)"
      }}
    >
      <h1 style={{ color: "#21143f" }}>
        {isEditRoute ? "Edit Event" : "Add New Event"}
      </h1>

      <form onSubmit={handleSubmit}>
        <label>Event Title</label>
        <input
          style={inputStyle}
          name="title"
          value={formData.title}
          onChange={handleChange}
          required
        />

        <label>Category</label>
        <select
          style={inputStyle}
          name="category"
          value={formData.category}
          onChange={handleChange}
          required
        >
          <option value="">Select Category</option>
          {["Music", "Technology", "Sports", "Education", "Business", "Other"].map(
            (category) => (
              <option key={category} value={category}>
                {category}
              </option>
            )
          )}
        </select>

        <label>Event Description</label>
        <textarea
          style={inputStyle}
          name="description"
          value={formData.description}
          onChange={handleChange}
          rows="5"
          required
        />

        <label>Event Date</label>
        <input
          style={inputStyle}
          type="date"
          name="date"
          value={formData.date}
          onChange={handleChange}
          required
        />

        <label>Event Time</label>
        <input
          style={inputStyle}
          type="time"
          name="time"
          value={formData.time}
          onChange={handleChange}
          required
        />

        <label>Event Location</label>
        <input
          style={inputStyle}
          name="venue"
          value={formData.venue}
          onChange={handleChange}
          required
        />

        <label>Maximum Participants</label>
        <input
          style={inputStyle}
          type="number"
          name="capacity"
          min="1"
          value={formData.capacity}
          onChange={handleChange}
          required
        />

        <label>Ticket Price (₹)</label>
        <input
          style={inputStyle}
          type="number"
          name="ticket_price"
          min="0"
          step="0.01"
          value={formData.ticket_price}
          onChange={handleChange}
          required
        />

        <p style={{ color: "#777", fontSize: "13px" }}>
          Enter 0 for a free event.
        </p>

        <label style={{ display: "block", fontWeight: "bold" }}>
          Event Image
        </label>

        <input
          id="event-image-input"
          style={inputStyle}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleImageChange}
        />

        <p style={{ color: "#777", fontSize: "13px" }}>
          JPG, PNG, WEBP or GIF. Maximum size: 5 MB.
        </p>

        {imagePreview && (
          <div style={{ marginBottom: "20px" }}>
            <p><strong>Image Preview</strong></p>

            <img
              src={imagePreview}
              alt="Event Preview"
              style={{
                width: "100%",
                maxHeight: "260px",
                objectFit: "cover",
                borderRadius: "12px",
                border: "1px solid #ddd"
              }}
              onError={() => {
                console.error("Preview image failed:", imagePreview);
              }}
            />

            <button
              type="button"
              onClick={handleRemoveImage}
              style={{
                marginTop: "10px",
                padding: "9px 16px",
                background: "#dc2626",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer"
              }}
            >
              Remove Image
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "14px",
            background: "#7042c7",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            cursor: loading ? "not-allowed" : "pointer",
            fontSize: "16px",
            fontWeight: "bold"
          }}
        >
          {loading
            ? "Saving..."
            : isEditRoute
              ? "Update Event"
              : "Create Event"}
        </button>
      </form>
    </div>
  );
}
