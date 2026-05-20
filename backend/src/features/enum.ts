import { pgEnum } from "drizzle-orm/pg-core";

export const CACHE_EXPIRATION = 60; // 1 minute
export const REFRESH_TOKEN_EXPIRATION = 7 * 24 * 60 * 60;
export const OTP_EXPIRATION = 2 * 60; // 2 minutes

export const currencyCode = pgEnum("currency_code", ["USD", "VND"]);
export const groupRoleEnum = pgEnum("group_role", ["OWNER", "ADMIN", "MEMBER"]);
export const splitType = pgEnum("split_type", ["EQUAL", "EXACT", "PERCENTAGE"]);

export const Currency = {
  USD: "USD",
  VND: "VND",
} as const;

export const GroupRole = {
  OWNER: "OWNER",
  ADMIN: "ADMIN",
  MEMBER: "MEMBER",
} as const;

export const SplitType = {
  EQUAL: "EQUAL",
  EXACT: "EXACT",
  PERCENTAGE: "PERCENTAGE",
} as const;

export type CurrencyCode = (typeof currencyCode.enumValues)[number];
export type GroupRoleType = (typeof groupRoleEnum.enumValues)[number];
export type SplitTypeEnum = (typeof splitType.enumValues)[number];
