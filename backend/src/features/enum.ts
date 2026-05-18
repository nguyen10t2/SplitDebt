import { pgEnum } from "drizzle-orm/pg-core";

export const CACHE_EXPIRATION = 5 * 60;
export const REFRESH_TOKEN_EXPIRATION = 7 * 24 * 60 * 60;

export const currencyCode = pgEnum("currency_code", ["USD", "VND"]);

export const groupRoleEnum = pgEnum("group_role", ["OWNER", "ADMIN", "MEMBER"]);

export const splitType = pgEnum("split_type", ["EQUAL", "EXACT", "PERCENTAGE"]);

export type CurrencyCode = (typeof currencyCode.enumValues)[number];
export type GroupRole = (typeof groupRoleEnum.enumValues)[number];
export type SplitType = (typeof splitType.enumValues)[number];
