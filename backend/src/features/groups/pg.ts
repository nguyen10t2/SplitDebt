import { and, eq, isNull, sql } from "drizzle-orm";
import { db, type DbType } from "../../configs/db";
import type { GroupRepository } from "./repository";
import {
  groupMembers,
  groups,
  type GroupEntity,
  type GroupMemberEntity,
  type NewGroupEntity,
  type NewGroupMemberEntity,
} from "./schema";
import AppError from "../../types/error";
import { users } from "../users/schema";

export class DrizzleGroups implements GroupRepository {
  private baseQuery(pool: DbType = db) {
    return pool;
  }

  async create(data: NewGroupEntity, pool?: DbType): Promise<GroupEntity> {
    const query = this.baseQuery(pool);
    const [result] = await query.insert(groups).values(data).returning();
    return result;
  }

  async findById(id: string, pool?: DbType): Promise<GroupEntity | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .select()
      .from(groups)
      .where(and(eq(groups.id, id), isNull(groups.deletedAt)));
    return result;
  }

  async addMember(
    data: NewGroupMemberEntity,
    pool?: DbType,
  ): Promise<GroupMemberEntity> {
    const query = this.baseQuery(pool);
    try {
      const [result] = await query
        .insert(groupMembers)
        .values(data)
        .returning();
      return result;
    } catch (error: any) {
      if (error.code === "23505") {
        throw AppError.Conflict("User is already a member of this group");
      }
      throw error;
    }
  }

  async findMembers(
    groupId: string,
    pool?: DbType,
  ): Promise<(GroupMemberEntity & { fullName: string })[]> {
    const query = this.baseQuery(pool);
    const results = await query
      .select({
        fullName: users.fullName,
        groupId: groupMembers.groupId,
        joinedAt: groupMembers.joinedAt,
        role: groupMembers.role,
        userId: groupMembers.userId,
      })
      .from(groupMembers)
      .innerJoin(users, eq(groupMembers.userId, users.id))
      .where(eq(groupMembers.groupId, groupId));
    return results;
  }

  async findByInviteCode(
    code: string,
    pool?: DbType,
  ): Promise<GroupEntity | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .select()
      .from(groups)
      .where(and(eq(groups.inviteCode, code), isNull(groups.deletedAt)));
    return result;
  }

  async findAllByUser(
    userId: string,
    pool?: DbType,
  ): Promise<(GroupEntity & { userBalance?: number })[]> {
    const query = this.baseQuery(pool);

    const userPaid = sql<number>`COALESCE((SELECT SUM(amount) FROM expenses WHERE group_id = ${groups.id} AND payer_id = ${userId} AND deleted_at IS NULL), 0)`;
    const userOwes = sql<number>`COALESCE((SELECT SUM(share_amount) FROM expense_shares es JOIN expenses e ON e.id = es.expense_id WHERE e.group_id = ${groups.id} AND es.user_id = ${userId} AND e.deleted_at IS NULL), 0)`;
    const userSent = sql<number>`COALESCE((SELECT SUM(amount) FROM settlements WHERE group_id = ${groups.id} AND sender_id = ${userId} AND deleted_at IS NULL), 0)`;
    const userReceived = sql<number>`COALESCE((SELECT SUM(amount) FROM settlements WHERE group_id = ${groups.id} AND receiver_id = ${userId} AND deleted_at IS NULL), 0)`;

    const results = await query
      .select({
        createdAt: groups.createdAt,
        defaultCurrency: groups.defaultCurrency,
        deletedAt: groups.deletedAt,
        description: groups.description,
        id: groups.id,
        inviteCode: groups.inviteCode,
        name: groups.name,
        updatedAt: groups.updatedAt,
        userBalance:
          sql<number>`(${userPaid} - ${userOwes} + ${userSent} - ${userReceived})::int`.as(
            "userBalance",
          ),
      })
      .from(groups)
      .innerJoin(groupMembers, eq(groups.id, groupMembers.groupId))
      .where(and(eq(groupMembers.userId, userId), isNull(groups.deletedAt)));

    return results;
  }

  async softDelete(
    id: string,
    pool?: DbType,
  ): Promise<GroupEntity | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .update(groups)
      .set({ deletedAt: new Date() })
      .where(and(eq(groups.id, id), isNull(groups.deletedAt)))
      .returning();
    return result;
  }
}
