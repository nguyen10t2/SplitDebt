import { randomInt, randomBytes } from "node:crypto";

/**
 * Generates a cryptographically secure 6-digit OTP.
 */
export const generateOTP = (): string => randomInt(100000, 1000000).toString();

/**
 * Generates a cryptographically secure 8-character invite code.
 */
export const generateInviteCode = (): string =>
  randomBytes(4).toString("hex").toUpperCase();
