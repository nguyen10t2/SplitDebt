import type { CurrencyCode } from "./common";

export interface UserResponse {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  preferredCurrency: CurrencyCode;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SignUpRequest {
  email: string;
  fullName: string;
  password: string;
  otp: string;
}

export interface SignInRequest {
  email: string;
  password: string;
}

export interface RequestOtpRequest {
  email: string;
}

export interface SignInResponse {
  accessToken: string;
  refreshToken: string;
}

export type AuthMeResponse = UserResponse;
