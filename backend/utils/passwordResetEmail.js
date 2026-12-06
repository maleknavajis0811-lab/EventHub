
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendPasswordResetEmail = async ({ email, otp }) => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is missing in environment variables");
  }

  const fromEmail = process.env.MAIL_FROM;

  if (!fromEmail) {
    throw new Error("MAIL_FROM is missing in environment variables");
  }

  const { data, error } = await resend.emails.send({
    from: fromEmail,
    to: [email],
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

        <p>This OTP is valid for <b>5 minutes</b>.</p>

        <p>Do not share this OTP with anyone.</p>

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

  if (error) {
    console.error("Resend password reset email error:", error);
    throw new Error("Failed to send password reset email");
  }

  return data;
};
