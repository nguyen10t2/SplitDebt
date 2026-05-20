import { index, pgTable, primaryKey, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { created, updated, uuidV7 } from "../../helpers/drizzle_custom";
import { users } from "../users/schema";
import { currencyCode, groupRoleEnum, Currency, GroupRole } from "../enum";
import { relations, sql } from "drizzle-orm";

export const groups = pgTable(
  "groups",
  {
    createdAt: created("created_at"),
    defaultCurrency: currencyCode("default_currency").notNull().default(Currency.VND),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    description: text("description"),
    id: uuidV7("id").primaryKey(),
    inviteCode: varchar("invite_code", { length: 10 }).unique(),
    name: varchar("name", { length: 255 }).notNull(),
    updatedAt: updated("updated_at"),
  },
  (table) => [
    index("idx_groups_deleted")
      .on(table.deletedAt)
      .where(sql`deleted_at IS NULL`),
  ],
);

export const groupMembers = pgTable(
  "group_members",
  {
    groupId: uuidV7("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "restrict" }),
    joinedAt: created("joined_at"),
    role: groupRoleEnum("role").notNull().default(GroupRole.MEMBER),
    userId: uuidV7("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.userId] }),
    index("idx_group_members_user").on(table.userId),
  ],
);

export const groupsRelations = relations(groups, ({ many }) => ({
  members: many(groupMembers),
}));

export const groupMembersRelations = relations(groupMembers, ({ one }) => ({
  group: one(groups, {
    fields: [groupMembers.groupId],
    references: [groups.id],
  }),
  user: one(users, {
    fields: [groupMembers.userId],
    references: [users.id],
  }),
}));

export type GroupEntity = typeof groups.$inferSelect;
export type NewGroupEntity = typeof groups.$inferInsert;
export type GroupMemberEntity = typeof groupMembers.$inferSelect;
export type NewGroupMemberEntity = typeof groupMembers.$inferInsert;
