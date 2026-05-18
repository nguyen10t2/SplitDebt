import { bigint, check, index, pgTable, timestamp } from "drizzle-orm/pg-core";
import { created, updated, uuidV7 } from "../../helpers/drizzle_custom";
import { users } from "../users/schema";
import { groups } from "../groups/schema";
import { relations, sql } from "drizzle-orm";
import { currencyCode } from "../enum";

export const settlements = pgTable(
  "settlements",
  {
    amount: bigint("amount", { mode: "number" }).notNull(),
    createdAt: created("created_at"),
    currency: currencyCode("currency").notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    groupId: uuidV7("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "restrict" }),
    id: uuidV7("id").primaryKey(),
    receiverId: uuidV7("receiver_id")
      .notNull()
      .references(() => users.id),
    senderId: uuidV7("sender_id")
      .notNull()
      .references(() => users.id),
    settledAt: timestamp("settled_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: updated("updated_at"),
  },
  (table) => [
    index("idx_settlements_group_settled").on(table.groupId, table.settledAt),
    index("idx_settlements_sender").on(table.senderId),
    index("idx_settlements_receiver").on(table.receiverId),
    // Partial index for active settlements
    index("idx_settlements_active")
      .on(table.groupId)
      .where(sql`deleted_at IS NULL`),
    check("settlement_amount_positive", sql`${table.amount} > 0`),
  ],
);

export const settlementsRelations = relations(settlements, ({ one }) => ({
  group: one(groups, {
    fields: [settlements.groupId],
    references: [groups.id],
  }),
  receiver: one(users, {
    fields: [settlements.receiverId],
    references: [users.id],
    relationName: "receiver",
  }),
  sender: one(users, {
    fields: [settlements.senderId],
    references: [users.id],
    relationName: "sender",
  }),
}));

export type SettlementEntity = typeof settlements.$inferSelect;
export type NewSettlementEntity = typeof settlements.$inferInsert;
