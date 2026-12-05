
import React, { useState } from "react";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  MessageCircle,
  Headphones
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";

export default function Contact() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      await api.post("/contact", form);

      toast.success("Your message has been sent successfully!");

      setForm({
        name: "",
        email: "",
        subject: "",
        message: ""
      });

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Unable to send message. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="contact-page">

      {/* HERO */}
      <section className="contact-hero">
        <div className="contact-hero-content">
          <span className="contact-eyebrow">
            WE ARE HERE FOR YOU
          </span>

          <h1>
            Let's Start a <span>Conversation.</span>
          </h1>

          <p>
            Have a question, need assistance, or want to
            collaborate? We'd love to hear from you.
            Our team is ready to help.
          </p>
        </div>

        <div className="contact-hero-icon">
          <MessageCircle size={90} />
        </div>
      </section>

      {/* CONTACT CONTENT */}
      <section className="contact-content">

        {/* LEFT INFORMATION */}
        <div className="contact-info">

          <span className="contact-small-title">
            GET IN TOUCH
          </span>

          <h2>
            We'd Love to Hear From You!
          </h2>

          <p className="contact-description">
            Reach out to us through any of the following
            channels. We will do our best to respond
            as soon as possible.
          </p>

          <div className="contact-info-list">

            <div className="contact-info-item">
              <div className="contact-info-icon">
                <Mail size={23} />
              </div>

              <div>
                <h3>Email Us</h3>
                <p>support@eventhub.com</p>
              </div>
            </div>

            <div className="contact-info-item">
              <div className="contact-info-icon">
                <Phone size={23} />
              </div>

              <div>
                <h3>Call Us</h3>
                <p>+91 98765 43210</p>
              </div>
            </div>

            <div className="contact-info-item">
              <div className="contact-info-icon">
                <MapPin size={23} />
              </div>

              <div>
                <h3>Our Location</h3>
                <p>Ahmedabad, Gujarat, India</p>
              </div>
            </div>

            <div className="contact-info-item">
              <div className="contact-info-icon">
                <Clock size={23} />
              </div>

              <div>
                <h3>Working Hours</h3>
                <p>Monday - Saturday, 9 AM - 6 PM</p>
              </div>
            </div>

          </div>

          <div className="contact-help-card">
            <Headphones size={30} />

            <div>
              <h3>Need Quick Assistance?</h3>
              <p>
                Our support team is always ready
                to help you with your event queries.
              </p>
            </div>
          </div>

        </div>

        {/* CONTACT FORM */}
        <div className="contact-form-card">

          <div className="contact-form-heading">
            <span>CONTACT FORM</span>
            <h2>Send Us a Message</h2>
            <p>
              Fill out the form below and we'll
              get back to you shortly.
            </p>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="contact-form-row">

              <div className="contact-field">
                <label>Full Name</label>

                <input
                  type="text"
                  name="name"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />
              </div>

              <div className="contact-field">
                <label>Email Address</label>

                <input
                  type="email"
                  name="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>

            </div>

            <div className="contact-field">
              <label>Subject</label>

              <input
                type="text"
                name="subject"
                placeholder="What is your message about?"
                value={form.subject}
                onChange={handleChange}
                maxLength={150}
                required
              />
            </div>

            <div className="contact-field">
              <label>Your Message</label>

              <textarea
                name="message"
                placeholder="Write your message here..."
                rows="6"
                value={form.message}
                onChange={handleChange}
                maxLength={2000}
                required
              />
            </div>

            <button
              type="submit"
              className="contact-submit-btn"
              disabled={loading}
            >
              {loading ? "Sending..." : "Send Message"}
              <Send size={18} />
            </button>

            <p className="contact-form-note">
              Your information will only be used
              to respond to your enquiry.
            </p>

          </form>
        </div>

      </section>

      {/* BOTTOM CTA */}
      <section className="contact-bottom">
        <h2>Let's Make Every Event Special!</h2>

        <p>
          Thank you for choosing EventHub.
          We look forward to connecting with you.
        </p>
      </section>

    </div>
  );
}
