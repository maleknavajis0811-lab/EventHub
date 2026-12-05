
import nodemailer from "nodemailer";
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
// SMTP TRANSPORTER
// ======================================

const createTransporter = () => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error("SMTP configuration missing");
  }

  const secure =
    process.env.SMTP_SECURE !== undefined
      ? String(process.env.SMTP_SECURE).toLowerCase() === "true"
      : port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000
  });
};

// ======================================
// CREATE PASSWORD PROTECTED PDF
// ======================================

const createTicketPDF = async (ticket) => {

  const ticketCode =
    ticket.ticket_code ||
    `EVTH-${String(ticket.registration_id).padStart(6, "0")}`;

  // Ticket number is the PDF opening password
  const pdfPassword = ticketCode;

  // QR CODE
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

      // PDF ENCRYPTION
      pdfVersion: "1.7ext3",

      // User must enter ticket code
      userPassword: pdfPassword,

      // Separate owner password
      ownerPassword:
        process.env.PDF_OWNER_PASSWORD || randomUUID(),

      // User permissions
      permissions: {
        printing: "highResolution",
        contentAccessibility: true
      }

    });

    const chunks = [];

    doc.on("data", (chunk) => {
      chunks.push(chunk);
    });

    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    doc.on("error", reject);

    // ======================================
    // HEADER
    // ======================================

    doc
      .fontSize(28)
      .fillColor("#7042c7")
      .text("EVENTHUB", {
        align: "center"
      });

    doc.moveDown(0.5);

    doc
      .fontSize(18)
      .fillColor("#222222")
      .text("DIGITAL EVENT TICKET", {
        align: "center"
      });

    doc.moveDown(1.5);

    // ======================================
    // EVENT NAME
    // ======================================

    doc
      .fontSize(21)
      .fillColor("#7042c7")
      .text(String(ticket.event_title || "Event"), {
        align: "center"
      });

    doc.moveDown(1.5);

    // ======================================
    // PARTICIPANT DETAILS
    // ======================================

    doc
      .fontSize(13)
      .fillColor("#222222");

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

      doc
        .font("Helvetica-Bold")
        .text(`${label}: `, {
          continued: true
        });

      doc
        .font("Helvetica")
        .text(String(value ?? "TBA"));

      doc.moveDown(0.6);

    });

    doc.moveDown(1);

    // ======================================
    // QR CODE
    // ======================================

    const qrWidth = 170;
    const qrX = (doc.page.width - qrWidth) / 2;

    doc.image(qrBuffer, qrX, doc.y, {
      width: qrWidth,
      height: qrWidth
    });

    doc.y += qrWidth + 20;

    // ======================================
    // CONFIRMATION
    // ======================================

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
        {
          align: "center"
        }
      );

    doc.moveDown(0.5);

    doc
      .fontSize(9)
      .text(
        "Thank you for choosing EventHub!",
        {
          align: "center"
        }
      );

    doc.end();

  });
};

// ======================================
// SEND REGISTRATION EMAIL + PDF
// ======================================

export const sendRegistrationEmail = async (ticket) => {

  try {

    if (!ticket.email) {
      throw new Error("Participant email address is missing");
    }

    if (!ticket.registration_id) {
      throw new Error("Registration ID is missing");
    }

    const transporter = createTransporter();

    const ticketCode =
      ticket.ticket_code ||
      `EVTH-${String(ticket.registration_id).padStart(6, "0")}`;

    // ======================================
    // CREATE ENCRYPTED PDF
    // ======================================

    const pdfBuffer = await createTicketPDF({
      ...ticket,
      ticket_code: ticketCode
    });

    // ======================================
    // ESCAPE HTML DATA
    // ======================================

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

    // ======================================
    // EMAIL OPTIONS
    // ======================================

    const mailOptions = {

      from:
        process.env.MAIL_FROM ||
        process.env.SMTP_USER,

      to: ticket.email,

      subject:
        `Congratulations! Your ${ticket.event_title || "Event"} Registration is Confirmed`,

      text: `
Hello ${ticket.full_name},

Congratulations! Your EventHub registration is confirmed.

Event: ${ticket.event_title}

Ticket Code: ${ticketCode}

Date: ${formatDate(ticket.event_date || ticket.date)}

Time: ${formatTime(ticket.event_time || ticket.time)}

Venue: ${ticket.venue || "TBA"}

Amount: Rs. ${ticket.amount}

IMPORTANT - DIGITAL TICKET PASSWORD

Your attached PDF ticket is password protected.

To open your PDF, enter your Ticket Code as the password:

PDF Password: ${ticketCode}

Please enter the password exactly as shown.

Please show your ticket QR code at the event entrance.

Thank you for choosing EventHub!

EventHub Team
      `,

      html: `
        <div style="
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: auto;
          padding: 25px;
          border: 1px solid #eeeeee;
          border-radius: 12px;
          color: #333333;
        ">

          <h1 style="color: #7042c7;">
            Congratulations, ${name}!
          </h1>

          <h2>
            Your Registration is Confirmed 🎉
          </h2>

          <p>
            Thank you for registering with EventHub.
            We are excited to have you at our event!
          </p>

          <div style="
            background: #f5f0ff;
            padding: 20px;
            border-radius: 10px;
          ">

            <h3>${eventTitle}</h3>

            <p><b>Ticket Code:</b> ${safeTicketCode}</p>

            <p><b>Date:</b> ${eventDate}</p>

            <p><b>Time:</b> ${eventTime}</p>

            <p><b>Venue:</b> ${venue}</p>

            <p><b>Amount:</b> Rs. ${amount}</p>

            <p><b>Email:</b> ${email}</p>

          </div>

          <div style="
            background: #fff7e6;
            border: 1px solid #f5d28b;
            padding: 20px;
            border-radius: 10px;
            margin-top: 20px;
          ">

            <h3 style="color: #a66a00;">
              🔐 Your Digital Ticket is Password Protected
            </h3>

            <p>
              Your EventHub digital ticket is attached
              to this email as an encrypted PDF.
            </p>

            <p>
              To open your PDF, enter your Ticket Code
              as the password.
            </p>

            <div style="
              background: #ffffff;
              padding: 15px;
              border-radius: 8px;
              text-align: center;
            ">

              <p style="margin: 0; color: #666666;">
                YOUR PDF PASSWORD
              </p>

              <h2 style="
                color: #7042c7;
                letter-spacing: 2px;
                margin-bottom: 0;
              ">
                ${safeTicketCode}
              </h2>

            </div>

            <p style="font-size: 13px;">
              Please enter the Ticket Code exactly as shown.
            </p>

          </div>

          <p>
            Please keep your ticket safe and show its QR code
            at the event entrance.
          </p>

          <h3 style="color: #7042c7;">
            Thank you for choosing EventHub!
          </h3>

          <p>
            Best Regards,<br />
            EventHub Team
          </p>

        </div>
      `,

      attachments: [
        {
          filename: `EventHub-Ticket-${ticketCode}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf"
        }
      ]

    };

    // ======================================
    // SEND EMAIL
    // ======================================

    const info = await transporter.sendMail(mailOptions);

    console.log("=================================");
    console.log("REGISTRATION EMAIL SENT");
    console.log("To:", ticket.email);
    console.log("Ticket:", ticketCode);
    console.log("PDF PASSWORD PROTECTION: ENABLED");
    console.log("Message ID:", info.messageId);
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
