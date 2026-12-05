import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Ticket,
  Users,
  ShieldCheck,
  Target,
  Eye,
  Heart,
  Sparkles,
  ArrowRight,
  Zap
} from "lucide-react";

export default function About() {
  const navigate = useNavigate();

  const features = [
    {
      icon: CalendarDays,
      title: "Discover Events",
      desc: "Explore exciting events and find experiences that match your interests."
    },
    {
      icon: Ticket,
      title: "Easy Registration",
      desc: "Register for your favourite events with a simple and smooth process."
    },
    {
      icon: ShieldCheck,
      title: "Secure Booking",
      desc: "Enjoy reliable registration and digital ticket verification."
    },
    {
      icon: Users,
      title: "Manage Events",
      desc: "Organizers can easily manage events and track participants."
    }
  ];

  return (
    <div className="about-page">
      {/* HERO */}
      <section className="about-hero">
        <div className="about-hero-content">
          <span className="about-badge">
            <Sparkles size={16} />
            ABOUT EVENTHUB
          </span>

          <h1>
            Making Every Event
            <span> Unforgettable.</span>
          </h1>

          <p>
            EventHub is your destination for discovering,
            managing and experiencing amazing events.
            We bring event organizers and participants
            together on one platform.
          </p>

          <button
            type="button"
            className="about-primary-btn"
            onClick={() => navigate("/")}
          >
            Explore Events <ArrowRight size={18} />
          </button>
        </div>

        <div className="about-hero-visual">
          <div className="about-circle">
            <span>🎉</span>
          </div>

          <div className="about-floating-card">
            <CalendarDays size={20} />

            <div>
              <strong>Event Management</strong>
              <small>Everything in one place</small>
            </div>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="about-intro">
        <span className="about-label">WHO WE ARE</span>

        <h2>Your Events, Our Passion.</h2>

        <p>
          EventHub is designed to make event discovery
          and management easier for everyone. Whether
          you are an organizer planning an event or a
          participant looking for your next experience,
          EventHub makes the journey simple and convenient.
        </p>
      </section>

      {/* MISSION AND VISION */}
      <section className="about-mission-grid">
        <div className="about-info-card">
          <div className="about-info-icon">
            <Target />
          </div>

          <h3>Our Mission</h3>

          <p>
            Our mission is to simplify event management,
            make registrations effortless and connect
            people through memorable experiences.
          </p>
        </div>

        <div className="about-info-card">
          <div className="about-info-icon">
            <Eye />
          </div>

          <h3>Our Vision</h3>

          <p>
            Our vision is to create a convenient and
            reliable platform where discovering and
            organizing events becomes easier for everyone.
          </p>
        </div>
      </section>

      {/* FEATURES */}
      <section className="about-features">
        <div className="about-section-heading">
          <span className="about-label">WHAT WE OFFER</span>

          <h2>
            Everything You Need
            <span> In One Platform</span>
          </h2>

          <p>
            Powerful features designed to make
            every event experience better.
          </p>
        </div>

        <div className="about-feature-grid">
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div className="about-feature-card" key={feature.title}>
                <div className="about-feature-icon">
                  <Icon size={24} />
                </div>

                <h3>{feature.title}</h3>

                <p>{feature.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="about-why">
        <div>
          <span className="about-label">WHY EVENTHUB?</span>

          <h2>
            Better Events.
            <span> Better Experiences.</span>
          </h2>

          <p>
            We believe managing and attending events
            should be simple, secure and enjoyable.
          </p>
        </div>

        <div className="about-benefits">
          <div>
            <Zap />
            <span>Simple and user-friendly platform</span>
          </div>

          <div>
            <ShieldCheck />
            <span>Secure ticket verification</span>
          </div>

          <div>
            <Heart />
            <span>Designed for organizers and participants</span>
          </div>

          <div>
            <Ticket />
            <span>Convenient digital event tickets</span>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="about-cta">
        <Sparkles size={30} />

        <h2>Ready to Create Unforgettable Memories?</h2>

        <p>
          Discover exciting events and become part
          of something amazing with EventHub.
        </p>

        <button
          type="button"
          onClick={() => navigate("/")}
        >
          Discover Events <ArrowRight size={18} />
        </button>
      </section>
    </div>
  );
}