import nodemailer from "nodemailer";
import { get_env } from "../helpers";
import { logger } from "./log";

const transporter = nodemailer.createTransport({
  host: get_env("SMTP_HOST", "localhost"),
  port: parseInt(get_env("SMTP_PORT", "587")),
  secure: parseInt(get_env("SMTP_PORT", "587")) === 465,
  auth: {
    user: get_env("SMTP_USER", "test"),
    pass: get_env("SMTP_PASS", "test"),
  },
});

export const sendOTP = async (to: string, otp: string) => {
  try {
    await transporter.sendMail({
      from: get_env("SMTP_FROM", "test@test.com"),
      to,
      subject: "Your SplitDebt Verification Code",
      text: `Your verification code is: ${otp}. It will expire in 5 minutes.`,
      html: `<p>Your verification code is: <b>${otp}</b>. It will expire in 5 minutes.</p>`,
    });
    logger.info({ to }, "OTP email sent successfully");
  } catch (error) {
    logger.error({ error, to }, "Failed to send OTP email");
    throw new Error("Failed to send OTP email");
  }
};
