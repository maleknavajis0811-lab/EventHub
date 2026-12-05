
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  CalendarDays,
  Clock,
  MapPin,
  User,
  Mail,
  Ticket as TicketIcon,
  Download,
  ArrowLeft,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import api from "../api";
import toast from "react-hot-toast";

function Ticket() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTicket = async () => {
      try {
        const response = await api.get(
          `/registrations/ticket/${id}`
        );

        setTicket(response.data.ticket);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
          "Unable to load ticket"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTicket();
  }, [id]);

  const printTicket = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="digital-ticket-loading">
        <div className="ticket-loader"></div>
        <h3>Preparing Your Ticket...</h3>
        <p>Please wait while we load your digital ticket.</p>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="digital-ticket-loading">
        <TicketIcon size={50} />
        <h2>Ticket Not Found</h2>
        <p>Your digital ticket could not be loaded.</p>
        <button
          className="ticket-back-btn"
          onClick={() => navigate("/my-events")}
        >
          <ArrowLeft size={17} />
          Back to My Events
        </button>
      </div>
    );
  }

  const bookingId = `EVTH-${String(
    ticket.registration_id
  ).padStart(6, "0")}`;

  const eventDate = ticket.date
    ? new Date(ticket.date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        timeZone: "UTC"
      })
    : "Date unavailable";

  return (
    <div className="digital-ticket-page">

      <div className="ticket-topbar">
        <button
          className="ticket-back-link"
          onClick={() => navigate("/my-events")}
        >
          <ArrowLeft size={18} />
          Back to My Events
        </button>

        <span className="ticket-secure">
          <ShieldCheck size={17} />
          Secure Digital Ticket
        </span>
      </div>

      <div className="ticket-intro">
        <span className="ticket-eyebrow">
          <Sparkles size={15} />
          YOUR EVENT EXPERIENCE
        </span>

        <h1>Your Digital Ticket</h1>

        <p>
          Your next unforgettable experience starts here.
          Keep your ticket ready at the entrance.
        </p>
      </div>

      <div className="premium-ticket" id="print-ticket">

        {/* Ticket Header */}
        <div className="ticket-header">

          <div className="ticket-brand">
            <div className="ticket-brand-icon">
              <CalendarDays size={25} />
            </div>

            <div>
              <h2>Event<span>Hub</span></h2>
              <small>EXPERIENCES THAT MATTER</small>
            </div>
          </div>

          <div className="ticket-status">
            <ShieldCheck size={15} />
            {ticket.status}
          </div>

          <div className="ticket-header-content">
            <span>YOU'RE INVITED TO</span>
            <h1>{ticket.title || "Event Experience"}</h1>
            <p>
              Get ready for an amazing experience!
            </p>
          </div>

        </div>

        {/* Ticket Information */}
        <div className="ticket-body">

          <div className="ticket-details">

            <div className="ticket-section-title">
              <span>01</span>
              EVENT INFORMATION
            </div>

            <div className="ticket-detail-grid">

              <div className="ticket-detail-item">
                <div className="ticket-detail-icon">
                  <CalendarDays size={20} />
                </div>
                <div>
                  <small>EVENT DATE</small>
                  <strong>{eventDate}</strong>
                </div>
              </div>

              <div className="ticket-detail-item">
                <div className="ticket-detail-icon">
                  <Clock size={20} />
                </div>
                <div>
                  <small>EVENT TIME</small>
                  <strong>{ticket.time || "Not specified"}</strong>
                </div>
              </div>

              <div className="ticket-detail-item">
                <div className="ticket-detail-icon">
                  <MapPin size={20} />
                </div>
                <div>
                  <small>VENUE</small>
                  <strong>{ticket.venue || "Not specified"}</strong>
                </div>
              </div>

              <div className="ticket-detail-item">
                <div className="ticket-detail-icon">
                  <TicketIcon size={20} />
                </div>
                <div>
                  <small>CATEGORY</small>
                  <strong>{ticket.category || "General"}</strong>
                </div>
              </div>

            </div>

            <div className="ticket-section-title participant-title">
              <span>02</span>
              PARTICIPANT INFORMATION
            </div>

            <div className="participant-box">

              <div className="participant-item">
                <User size={19} />
                <div>
                  <small>PARTICIPANT NAME</small>
                  <strong>{ticket.participant_name}</strong>
                </div>
              </div>

              <div className="participant-item">
                <Mail size={19} />
                <div>
                  <small>EMAIL ADDRESS</small>
                  <strong>{ticket.participant_email}</strong>
                </div>
              </div>

            </div>

            <div className="booking-id-box">
              <small>YOUR BOOKING ID</small>
              <h2>{bookingId}</h2>
              <span>Keep this ID safe for verification.</span>
            </div>

          </div>

          {/* QR Section */}
          <div className="ticket-qr-section">

            <div className="qr-decoration">
              <Sparkles size={20} />
            </div>

            <h3>Your Entry Pass</h3>

            <p>
              Scan this QR code at the event entrance.
            </p>

            <div className="qr-code-wrapper">
              <QRCodeSVG
                value={bookingId}
                size={180}
                level="H"
                includeMargin={true}
                bgColor="#ffffff"
                fgColor="#171a38"
              />
            </div>

            <div className="qr-verified">
              <ShieldCheck size={16} />
              DIGITAL TICKET
            </div>

            <div className="qr-booking">
              BOOKING ID
              <strong>{bookingId}</strong>
            </div>

          </div>

        </div>

        {/* Ticket Footer */}
        <div className="premium-ticket-footer">
          <div>
            <h3>Thank You for Choosing EventHub!</h3>
            <p>
              Please present this QR code at the entrance.
              Each ticket can only be used once.
            </p>
          </div>

          <div className="ticket-footer-symbol">
            EVENTHUB
            <span>✦</span>
          </div>
        </div>

      </div>

      {/* Action Buttons */}
      <div className="ticket-actions">

        <button
          className="ticket-download-btn"
          onClick={printTicket}
        >
          <Download size={19} />
          Print / Save as PDF
        </button>

        <button
          className="ticket-secondary-btn"
          onClick={() => navigate("/my-events")}
        >
          <ArrowLeft size={18} />
          My Events
        </button>

      </div>

      <p className="ticket-bottom-note">
        <ShieldCheck size={15} />
        Your digital ticket is unique and securely linked
        to your registration.
      </p>

      <style>{`
        .digital-ticket-page {
          min-height: 100vh;
          padding: 35px 5%;
          background: #080d20;
          color: white;
        }

        .ticket-topbar {
          max-width: 1050px;
          margin: auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
        }

        .ticket-back-link {
          background: transparent;
          border: 0;
          color: #c4c7dd;
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
        }

        .ticket-secure {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #a99aff;
          font-size: 13px;
        }

        .ticket-intro {
          text-align: center;
          margin: 55px auto 35px;
        }

        .ticket-eyebrow {
          color: #a999ff;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 11px;
          letter-spacing: 2px;
          font-weight: 800;
        }

        .ticket-intro h1 {
          font-size: clamp(30px, 5vw, 43px);
          margin: 13px 0;
          color: white;
          font-family: Outfit, sans-serif;
        }

        .ticket-intro p {
          color: #a6acc4;
          font-size: 14px;
        }

        .premium-ticket {
          max-width: 950px;
          margin: auto;
          background: #fff;
          color: #1b2039;
          border-radius: 19px;
          overflow: hidden;
          box-shadow: 0 25px 80px #00000055;
        }

        .ticket-header {
          padding: 30px 40px 45px;
          color: white;
          background:
            radial-gradient(circle at 85% 15%, #7955d9 0%, transparent 35%),
            linear-gradient(120deg, #151a3d, #29205b 60%, #172f52);
        }

        .ticket-brand {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .ticket-brand-icon {
          width: 43px;
          height: 43px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          background: #ffffff20;
          color: #c0b0ff;
        }

        .ticket-brand h2 {
          font-size: 24px;
          margin: 0;
          font-family: Outfit, sans-serif;
        }

        .ticket-brand h2 span {
          color: #ae98ff;
        }

        .ticket-brand small {
          font-size: 8px;
          letter-spacing: 1.5px;
          color: #c5c5e3;
        }

        .ticket-status {
          float: right;
          margin-top: -38px;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 13px;
          border-radius: 20px;
          background: #24bd8040;
          color: #9cf2c8;
          font-size: 11px;
          text-transform: uppercase;
          font-weight: 800;
        }

        .ticket-header-content {
          margin-top: 45px;
        }

        .ticket-header-content > span {
          font-size: 10px;
          color: #bcaaff;
          letter-spacing: 2px;
          font-weight: 800;
        }

        .ticket-header-content h1 {
          font-family: Outfit, sans-serif;
          font-size: clamp(27px, 4vw, 38px);
          margin: 12px 0;
          overflow-wrap: anywhere;
        }

        .ticket-header-content p {
          color: #c4c5dd;
          font-size: 14px;
        }

        .ticket-body {
          display: grid;
          grid-template-columns: 1.5fr 0.85fr;
          gap: 30px;
          padding: 40px;
        }

        .ticket-section-title {
          font-size: 11px;
          letter-spacing: 1.3px;
          font-weight: 800;
          color: #777b91;
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 25px;
        }

        .ticket-section-title span {
          color: #7658e8;
          background: #f0edff;
          border-radius: 6px;
          padding: 6px 8px;
        }

        .ticket-detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 27px 15px;
        }

        .ticket-detail-item {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .ticket-detail-icon {
          width: 39px;
          height: 39px;
          min-width: 39px;
          border-radius: 10px;
          display: grid;
          place-items: center;
          color: #7058e8;
          background: #f0edff;
        }

        .ticket-detail-item small,
        .participant-item small {
          display: block;
          font-size: 9px;
          color: #898ba0;
          letter-spacing: 1px;
          margin-bottom: 5px;
          font-weight: 800;
        }

        .ticket-detail-item strong,
        .participant-item strong {
          font-size: 13px;
          color: #252941;
          overflow-wrap: anywhere;
        }

        .participant-title {
          margin-top: 38px;
        }

        .participant-box {
          display: grid;
          gap: 17px;
          background: #f8f7fc;
          padding: 20px;
          border-radius: 12px;
        }

        .participant-item {
          display: flex;
          align-items: center;
          gap: 13px;
          color: #7658e8;
          min-width: 0;
        }

        .booking-id-box {
          margin-top: 23px;
          background: #f0edff;
          border: 1px dashed #9c8bea;
          border-radius: 12px;
          padding: 18px;
          text-align: center;
        }

        .booking-id-box small {
          color: #77718f;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .booking-id-box h2 {
          color: #4933a7;
          font-family: Outfit, sans-serif;
          letter-spacing: 3px;
          font-size: 25px;
          margin: 8px 0;
          overflow-wrap: anywhere;
        }

        .booking-id-box span {
          color: #77718f;
          font-size: 11px;
        }

        .ticket-qr-section {
          background: #f8f7fc;
          border: 1px solid #e9e6f4;
          border-radius: 15px;
          padding: 27px 15px;
          text-align: center;
          align-self: center;
        }

        .qr-decoration {
          width: 42px;
          height: 42px;
          margin: 0 auto 12px;
          display: grid;
          place-items: center;
          border-radius: 12px;
          color: #7455df;
          background: #ebe5ff;
        }

        .ticket-qr-section h3 {
          font-size: 19px;
          font-family: Outfit, sans-serif;
          margin: 0 0 8px;
        }

        .ticket-qr-section > p {
          color: #85869a;
          font-size: 11px;
          line-height: 1.6;
        }

        .qr-code-wrapper {
          display: inline-flex;
          padding: 12px;
          margin: 18px auto;
          background: white;
          border: 1px solid #e5e5ec;
          border-radius: 10px;
        }

        .qr-code-wrapper svg {
          max-width: 100%;
          height: auto;
        }

        .qr-verified {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 6px;
          color: #168653;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .qr-booking {
          border-top: 1px dashed #d6d3e2;
          margin-top: 18px;
          padding-top: 15px;
          font-size: 9px;
          color: #88889c;
          letter-spacing: 1px;
        }

        .qr-booking strong {
          display: block;
          font-size: 15px;
          margin-top: 7px;
          color: #3d3673;
        }

        .premium-ticket-footer {
          border-top: 2px dashed #dddde7;
          padding: 24px 40px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
        }

        .premium-ticket-footer h3 {
          font-size: 14px;
          color: #272b45;
          margin-bottom: 6px;
        }

        .premium-ticket-footer p {
          color: #88889b;
          font-size: 11px;
          line-height: 1.6;
        }

        .ticket-footer-symbol {
          color: #7254dd;
          font-weight: 900;
          font-size: 12px;
          white-space: nowrap;
        }

        .ticket-footer-symbol span {
          color: #9c7cff;
          margin-left: 5px;
        }

        .ticket-actions {
          max-width: 950px;
          margin: 28px auto 0;
          display: flex;
          justify-content: center;
          gap: 13px;
          flex-wrap: wrap;
        }

        .ticket-download-btn,
        .ticket-secondary-btn,
        .ticket-back-btn {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          gap: 9px;
          padding: 14px 23px;
          border-radius: 9px;
          cursor: pointer;
          font-weight: 700;
          font-size: 13px;
        }

        .ticket-download-btn {
          color: white;
          border: 0;
          background: linear-gradient(110deg, #7955ec, #4939bd);
        }

        .ticket-secondary-btn,
        .ticket-back-btn {
          color: white;
          border: 1px solid #555675;
          background: #171d38;
        }

        .ticket-bottom-note {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 7px;
          color: #969bb4;
          font-size: 11px;
          margin: 24px auto 0;
          text-align: center;
          flex-wrap: wrap;
        }

        .digital-ticket-loading {
          min-height: 75vh;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 13px;
          background: #080d20;
          color: white;
          text-align: center;
          padding: 25px;
        }

        .digital-ticket-loading p {
          color: #a6acc4;
        }

        .ticket-loader {
          width: 40px;
          height: 40px;
          border: 4px solid #34345c;
          border-top-color: #8665f2;
          border-radius: 50%;
          animation: ticket-spin .8s linear infinite;
        }

        @keyframes ticket-spin {
          to { transform: rotate(360deg); }
        }

        @media(max-width: 700px) {
          .digital-ticket-page {
            padding: 22px 12px;
          }

          .ticket-intro {
            margin: 40px auto 25px;
          }

          .ticket-body {
            grid-template-columns: 1fr;
            padding: 25px 20px;
          }

          .ticket-header {
            padding: 25px 22px 35px;
          }

          .ticket-status {
            float: none;
            display: inline-flex;
            margin-top: 20px;
          }

          .ticket-header-content {
            margin-top: 25px;
          }

          .ticket-detail-grid {
            grid-template-columns: 1fr 1fr;
            gap: 22px 10px;
          }

          .premium-ticket-footer {
            padding: 22px;
          }
        }

        @media(max-width: 400px) {
          .ticket-detail-grid {
            grid-template-columns: 1fr;
          }

          .ticket-secure {
            font-size: 10px;
          }

          .premium-ticket-footer {
            flex-direction: column;
            align-items: flex-start;
          }
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }

          body {
            background: white !important;
            print-color-adjust: exact !important;
            -webkit-print-color-adjust: exact !important;
          }

          .digital-ticket-page {
            background: white !important;
            padding: 0 !important;
            min-height: auto !important;
          }

          .ticket-topbar,
          .ticket-intro,
          .ticket-actions,
          .ticket-bottom-note {
            display: none !important;
          }

          .premium-ticket {
            max-width: 100% !important;
            box-shadow: none !important;
            border: 1px solid #ddd !important;
            break-inside: avoid;
          }

          .ticket-header {
            print-color-adjust: exact !important;
            -webkit-print-color-adjust: exact !important;
          }

          .ticket-body {
            grid-template-columns: 1.5fr 0.85fr !important;
            padding: 20px !important;
            gap: 15px !important;
          }

          .ticket-detail-grid {
            grid-template-columns: 1fr 1fr !important;
          }

          .ticket-detail-item strong,
          .participant-item strong {
            font-size: 10px !important;
          }

          .ticket-qr-section {
            break-inside: avoid;
          }
        }
      `}</style>

    </div>
  );
}

export default Ticket;
