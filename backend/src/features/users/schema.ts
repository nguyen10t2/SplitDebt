import { boolean, index, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { created, lower, updated, uuidV7 } from "../../helpers/drizzle_custom";
import { relations, sql } from "drizzle-orm";
import { currencyCode, Currency } from "../enum";
import { groupMembers } from "../groups/schema";
import { expenseShares, expenses } from "../expenses/schema";
import { settlements } from "../settlements/schema";

export const users = pgTable(
  "users",
  {
    createdAt: created("created_at"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    email: lower("email", { length: 255 }).unique().notNull(),
    emailVerified: boolean("email_verified").notNull().default(false),
    fullName: varchar("full_name", { length: 255 }).notNull(),
    id: uuidV7("id").primaryKey(),
    isActive: boolean("is_active").notNull().default(true),
    passwordHash: text("password_hash"),
    googleId: varchar("google_id", { length: 255 }).unique(),
    avatarUrl: text("avatar_url"),
    phone: varchar("phone", { length: 16 }),
    phoneVerified: boolean("phone_verified").notNull().default(false),
    preferredCurrency: currencyCode("preferred_currency").notNull().default(Currency.VND),
    updatedAt: updated("updated_at"),
  },
  (table) => [
    index("idx_users_active")
      .on(table.isActive)
      .where(sql`is_active = true`),
    index("idx_users_deleted")
      .on(table.deletedAt)
      .where(sql`deleted_at IS NULL`),
    index("idx_users_google_id").on(table.googleId),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  createdExpenses: many(expenses, { relationName: "creator" }),
  expenseShares: many(expenseShares),
  memberships: many(groupMembers),
  paidExpenses: many(expenses, { relationName: "payer" }),
  receivedSettlements: many(settlements, { relationName: "receiver" }),
  sentSettlements: many(settlements, { relationName: "sender" }),
}));

export type UserEntity = typeof users.$inferSelect;
export type NewUserEntity = typeof users.$inferInsert;
