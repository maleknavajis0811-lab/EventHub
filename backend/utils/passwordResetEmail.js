
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: String(process.env.SMTP_SECURE) === "true",

  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

export const sendPasswordResetEmail = async ({
  email,
  otp
}) => {
  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,

    to: email,

    subject: "EventHub - Password Reset OTP",

    html: `
      <div style="
        max-width:600px;
        margin:auto;
        padding:30px;
        font-family:Arial,sans-serif;
        border:1px solid #eee;
        border-radius:15px;
      ">

        <h1 style="color:#7042c7;text-align:center">
          EventHub
        </h1>

        <h2>Hello!</h2>

        <p>
          We received a request to reset your EventHub account password.
        </p>

        <p>Your One-Time Password (OTP) is:</p>

        <div style="
          background:#f3edff;
          padding:20px;
          text-align:center;
          border-radius:10px;
          font-size:32px;
          font-weight:bold;
          letter-spacing:10px;
          color:#7042c7;
        ">
          ${otp}
        </div>

        <p>
          This OTP is valid for <b>5 minutes</b>.
        </p>

        <p>
          Do not share this OTP with anyone.
        </p>

        <p>
          If you did not request a password reset,
          please ignore this email.
        </p>

        <hr/>

        <p style="color:#777">
          Regards,<br/>
          EventHub Security Team
        </p>

      </div>
    `
  });

  return info;
};
