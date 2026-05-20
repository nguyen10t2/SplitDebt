import {
  bigint,
  check,
  index,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { created, updated, uuidV7 } from "../../helpers/drizzle_custom";
import { users } from "../users/schema";
import { groups } from "../groups/schema";
import { currencyCode, splitType, SplitType } from "../enum";
import { relations, sql } from "drizzle-orm";

export const expenses = pgTable(
  "expenses",
  {
    amount: bigint("amount", { mode: "number" }).notNull(),
    createdAt: created("created_at"),
    createdById: uuidV7("created_by_id")
      .notNull()
      .references(() => users.id),
    currency: currencyCode("currency").notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    description: varchar("description", { length: 255 }).notNull(),
    expenseDate: timestamp("expense_date", { withTimezone: true }).notNull().defaultNow(),
    groupId: uuidV7("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "restrict" }),
    id: uuidV7("id").primaryKey(),
    payerId: uuidV7("payer_id")
      .notNull()
      .references(() => users.id),
    splitType: splitType("split_type").notNull().default(SplitType.EQUAL),
    updatedAt: updated("updated_at"),
  },
  (table) => [
    index("idx_expenses_group_created").on(table.groupId, table.createdAt),
    index("idx_expenses_payer").on(table.payerId),
    index("idx_expenses_active")
      .on(table.groupId)
      .where(sql`deleted_at IS NULL`),
    check("amount_positive", sql`${table.amount} > 0`),
  ],
);

export const expenseShares = pgTable(
  "expense_shares",
  {
    createdAt: created("created_at"),
    expenseId: uuidV7("expense_id")
      .notNull()
      .references(() => expenses.id, { onDelete: "cascade" }),
    id: uuidV7("id").primaryKey(),
    shareAmount: bigint("share_amount", { mode: "number" }).notNull(),
    sharePercentage: integer("share_percentage"),
    updatedAt: updated("updated_at"),
    userId: uuidV7("user_id")
      .notNull()
      .references(() => users.id),
  },
  (table) => [
    uniqueIndex("uq_expense_user").on(table.expenseId, table.userId),
    index("idx_expense_shares_user").on(table.userId),
    check("share_amount_non_negative", sql`${table.shareAmount} >= 0`),
    check(
      "share_percentage_valid",
      sql`${table.sharePercentage} >= 0 AND ${table.sharePercentage} <= 10000`,
    ),
  ],
);

export const expensesRelations = relations(expenses, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [expenses.createdById],
    references: [users.id],
    relationName: "creator",
  }),
  group: one(groups, {
    fields: [expenses.groupId],
    references: [groups.id],
  }),
  payer: one(users, {
    fields: [expenses.payerId],
    references: [users.id],
    relationName: "payer",
  }),
  shares: many(expenseShares),
}));

export const expenseSharesRelations = relations(expenseShares, ({ one }) => ({
  expense: one(expenses, {
    fields: [expenseShares.expenseId],
    references: [expenses.id],
  }),
  user: one(users, {
    fields: [expenseShares.userId],
    references: [users.id],
  }),
}));

export type ExpenseEntity = typeof expenses.$inferSelect;
export type NewExpenseEntity = typeof expenses.$inferInsert;
export type ExpenseShareEntity = typeof expenseShares.$inferSelect;
export type NewExpenseShareEntity = typeof expenseShares.$inferInsert;
