
import { Resend } from "resend";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { randomUUID } from "crypto";

// ======================================
// HELPER FUNCTIONS
// ======================================

const escapeHtml = (value = "") => {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
};

const formatDate = (value) => {
  if (!value) return "TBA";

  if (value instanceof Date) {
    return value.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  }

  return String(value);
};

const formatTime = (value) => {
  if (!value) return "TBA";
  return String(value);
};

// ======================================
// RESEND CLIENT
// ======================================

const resend = new Resend(process.env.RESEND_API_KEY);

// ======================================
// CREATE PASSWORD PROTECTED PDF
// ======================================

const createTicketPDF = async (ticket) => {
  const ticketCode =
    ticket.ticket_code ||
    `EVTH-${String(ticket.registration_id).padStart(6, "0")}`;

  const qrBuffer = await QRCode.toBuffer(ticketCode, {
    type: "png",
    width: 300,
    margin: 2,
    errorCorrectionLevel: "H"
  });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 45,
      pdfVersion: "1.7ext3",
      userPassword: ticketCode,
      ownerPassword:
        process.env.PDF_OWNER_PASSWORD || randomUUID(),
      permissions: {
        printing: "highResolution",
        contentAccessibility: true
      }
    });

    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc
      .fontSize(28)
      .fillColor("#7042c7")
      .text("EVENTHUB", { align: "center" });

    doc.moveDown(0.5);

    doc
      .fontSize(18)
      .fillColor("#222222")
      .text("DIGITAL EVENT TICKET", { align: "center" });

    doc.moveDown(1.5);

    doc
      .fontSize(21)
      .fillColor("#7042c7")
      .text(String(ticket.event_title || "Event"), {
        align: "center"
      });

    doc.moveDown(1.5);

    doc.fontSize(13).fillColor("#222222");

    const details = [
      ["Participant", ticket.full_name],
      ["Email", ticket.email],
      ["Phone", ticket.phone],
      ["Event Date", formatDate(ticket.event_date || ticket.date)],
      ["Event Time", formatTime(ticket.event_time || ticket.time)],
      ["Venue", ticket.venue || "TBA"],
      ["Ticket Price", `Rs. ${ticket.amount}`],
      ["Ticket Code", ticketCode],
      ["Transaction ID", ticket.transaction_id || "N/A"],
      ["Payment Method", ticket.payment_method || "N/A"]
    ];

    details.forEach(([label, value]) => {
      doc.font("Helvetica-Bold").text(`${label}: `, {
        continued: true
      });

      doc.font("Helvetica").text(String(value ?? "TBA"));
      doc.moveDown(0.6);
    });

    doc.moveDown(1);

    const qrWidth = 170;
    const qrX = (doc.page.width - qrWidth) / 2;

    doc.image(qrBuffer, qrX, doc.y, {
      width: qrWidth,
      height: qrWidth
    });

    doc.y += qrWidth + 20;

    doc
      .fontSize(14)
      .fillColor("#16803c")
      .text("REGISTRATION CONFIRMED", {
        align: "center"
      });

    doc.moveDown(0.8);

    doc
      .fontSize(10)
      .fillColor("#666666")
      .text(
        "Please show this QR code at the event entrance.",
        { align: "center" }
      );

    doc.moveDown(0.5);

    doc
      .fontSize(9)
      .text("Thank you for choosing EventHub!", {
        align: "center"
      });

    doc.end();
  });
};

// ======================================
// SEND REGISTRATION EMAIL + PDF
// ======================================

export const sendRegistrationEmail = async (ticket) => {
  try {
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is missing");
    }

    if (!process.env.MAIL_FROM) {
      throw new Error("MAIL_FROM is missing");
    }

    if (!ticket.email) {
      throw new Error("Participant email address is missing");
    }

    if (!ticket.registration_id) {
      throw new Error("Registration ID is missing");
    }

    const ticketCode =
      ticket.ticket_code ||
      `EVTH-${String(ticket.registration_id).padStart(6, "0")}`;

    const pdfBuffer = await createTicketPDF({
      ...ticket,
      ticket_code: ticketCode
    });

    const name = escapeHtml(ticket.full_name);
    const eventTitle = escapeHtml(ticket.event_title);
    const eventDate = escapeHtml(
      formatDate(ticket.event_date || ticket.date)
    );
    const eventTime = escapeHtml(
      formatTime(ticket.event_time || ticket.time)
    );
    const venue = escapeHtml(ticket.venue || "TBA");
    const email = escapeHtml(ticket.email);
    const amount = escapeHtml(ticket.amount);
    const safeTicketCode = escapeHtml(ticketCode);

    const { data, error } = await resend.emails.send({
      from: process.env.MAIL_FROM,
      to: [ticket.email],

      subject: `Congratulations! Your ${ticket.event_title || "Event"} Registration is Confirmed`,

      text: `
Hello ${ticket.full_name},

Congratulations! Your EventHub registration is confirmed.

Event: ${ticket.event_title}
Ticket Code: ${ticketCode}
Date: ${formatDate(ticket.event_date || ticket.date)}
Time: ${formatTime(ticket.event_time || ticket.time)}
Venue: ${ticket.venue || "TBA"}
Amount: Rs. ${ticket.amount}

Your attached PDF ticket is password protected.
PDF Password: ${ticketCode}

Please show your ticket QR code at the event entrance.

Thank you for choosing EventHub!
EventHub Team
      `,

      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:25px;border:1px solid #eee;border-radius:12px;color:#333">
          <h1 style="color:#7042c7">Congratulations, ${name}!</h1>
          <h2>Your Registration is Confirmed 🎉</h2>
          <p>Thank you for registering with EventHub. We are excited to have you at our event!</p>

          <div style="background:#f5f0ff;padding:20px;border-radius:10px">
            <h3>${eventTitle}</h3>
            <p><b>Ticket Code:</b> ${safeTicketCode}</p>
            <p><b>Date:</b> ${eventDate}</p>
            <p><b>Time:</b> ${eventTime}</p>
            <p><b>Venue:</b> ${venue}</p>
            <p><b>Amount:</b> Rs. ${amount}</p>
            <p><b>Email:</b> ${email}</p>
          </div>

          <div style="background:#fff7e6;border:1px solid #f5d28b;padding:20px;border-radius:10px;margin-top:20px">
            <h3 style="color:#a66a00">🔐 Your Digital Ticket is Password Protected</h3>
            <p>Your EventHub digital ticket is attached as an encrypted PDF.</p>
            <p>Enter your Ticket Code to open the PDF:</p>
            <div style="background:white;padding:15px;border-radius:8px;text-align:center">
              <p style="color:#666">YOUR PDF PASSWORD</p>
              <h2 style="color:#7042c7;letter-spacing:2px">${safeTicketCode}</h2>
            </div>
          </div>

          <p>Please keep your ticket safe and show its QR code at the event entrance.</p>
          <h3 style="color:#7042c7">Thank you for choosing EventHub!</h3>
          <p>Best Regards,<br/>EventHub Team</p>
        </div>
      `,

      attachments: [
        {
          filename: `EventHub-Ticket-${ticketCode}.pdf`,
          content: pdfBuffer.toString("base64"),
          contentType: "application/pdf"
        }
      ]
    });

    if (error) {
      throw new Error(error.message || "Resend email failed");
    }

    console.log("=================================");
    console.log("REGISTRATION EMAIL SENT");
    console.log("To:", ticket.email);
    console.log("Ticket:", ticketCode);
    console.log("PDF PASSWORD PROTECTION: ENABLED");
    console.log("Resend ID:", data?.id);
    console.log("=================================");

    return true;

  } catch (error) {
    console.error("=================================");
    console.error("REGISTRATION EMAIL FAILED");
    console.error("Error:", error.message);
    console.error("=================================");

    throw error;
  }
};
