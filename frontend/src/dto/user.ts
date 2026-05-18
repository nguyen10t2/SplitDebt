import type { CurrencyCode } from "./common";

export interface UserResponse {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  preferredCurrency: CurrencyCode;
  isActive: boolean;
  createdAt: string; // JSON dates are strings
  updatedAt: string;
}

export interface SignInResponse {
  accessToken: string;
  refreshToken: string;
}

export type AuthMeResponse = UserResponse;
