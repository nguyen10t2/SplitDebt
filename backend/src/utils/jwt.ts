import * as jose from "jose";
import { get_env } from "../helpers";
import AppError from "../types/error";

const secretKey = new TextEncoder().encode(get_env("JWT_SECRET"));
const issuer = get_env("JWT_ISSUER", "default-issuer");
const audience = get_env("JWT_AUDIENCE", "default-audience");

namespace JWT {
  interface BasePayload extends jose.JWTPayload {
    sub: string;
    type: "access" | "refresh";
  }

  export type AccessPayload = BasePayload & {
    type: "access";
  };

  export type RefreshPayload = BasePayload & {
    jti: string;
    type: "refresh";
  };

  const sign = async (
    payload: AccessPayload | RefreshPayload,
    expiresIn: string | number,
  ) => {
    const jwt = new jose.SignJWT(payload)
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer(issuer)
      .setAudience(audience)
      .setIssuedAt()
      .setExpirationTime(expiresIn);

    if (payload.type === "refresh") {
      jwt.setJti(payload.jti);
    }

    return jwt.sign(secretKey);
  };

  export const genAccessToken = async (
    payload: AccessPayload,
    expiresIn: string | number = get_env("ACCESSTOKEN_EX", "15m"),
  ) => sign(payload, expiresIn);

  export const genRefreshToken = async (
    payload: RefreshPayload,
    expiresIn: string | number = get_env("REFRESHTOKEN_EX", "7d"),
  ) => sign(payload, expiresIn);

  export const verifyAccessToken = async (token: string) => {
    try {
      const { payload } = await jose.jwtVerify(token, secretKey, {
        audience,
        issuer,
      });

      if (payload.type !== "access") {
        throw AppError.Unauthorized("Invalid or expired token");
      }

      return payload as AccessPayload;
    } catch {
      throw AppError.Unauthorized("Invalid or expired token");
    }
  };

  export const verifyRefreshToken = async (token: string) => {
    try {
      const { payload } = await jose.jwtVerify(token, secretKey, {
        audience,
        issuer,
      });

      if (payload.type !== "refresh") {
        throw AppError.Unauthorized("Invalid or expired token");
      }

      return payload as RefreshPayload;
    } catch {
      throw AppError.Unauthorized("Invalid or expired token");
    }
  };
}

export default JWT;
