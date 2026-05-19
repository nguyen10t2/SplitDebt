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
import { expenses, expenseShares } from "../expenses/schema";
import { settlements } from "../settlements/schema";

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

    // Optimize: Calculate balances using a single aggregated subquery for each type to avoid repeated scanning
    const userPaidSub = query
      .select({
        groupId: expenses.groupId,
        total: sql<number>`SUM(${expenses.amount})`.as("total"),
      })
      .from(expenses)
      .where(and(eq(expenses.payerId, userId), isNull(expenses.deletedAt)))
      .groupBy(expenses.groupId)
      .as("user_paid_sub");

    const userOwesSub = query
      .select({
        groupId: expenses.groupId,
        total: sql<number>`SUM(${expenseShares.shareAmount})`.as("total"),
      })
      .from(expenseShares)
      .innerJoin(expenses, eq(expenseShares.expenseId, expenses.id))
      .where(and(eq(expenseShares.userId, userId), isNull(expenses.deletedAt)))
      .groupBy(expenses.groupId)
      .as("user_owes_sub");

    const userSentSub = query
      .select({
        groupId: settlements.groupId,
        total: sql<number>`SUM(${settlements.amount})`.as("total"),
      })
      .from(settlements)
      .where(
        and(eq(settlements.senderId, userId), isNull(settlements.deletedAt)),
      )
      .groupBy(settlements.groupId)
      .as("user_sent_sub");

    const userReceivedSub = query
      .select({
        groupId: settlements.groupId,
        total: sql<number>`SUM(${settlements.amount})`.as("total"),
      })
      .from(settlements)
      .where(
        and(eq(settlements.receiverId, userId), isNull(settlements.deletedAt)),
      )
      .groupBy(settlements.groupId)
      .as("user_received_sub");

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
        userBalance: sql<number>`(
          COALESCE("user_paid_sub"."total", 0) -
          COALESCE("user_owes_sub"."total", 0) +
          COALESCE("user_sent_sub"."total", 0) -
          COALESCE("user_received_sub"."total", 0)
        )::int`.as("userBalance"),
      })
      .from(groups)
      .innerJoin(groupMembers, eq(groups.id, groupMembers.groupId))
      .leftJoin(userPaidSub, eq(groups.id, userPaidSub.groupId))
      .leftJoin(userOwesSub, eq(groups.id, userOwesSub.groupId))
      .leftJoin(userSentSub, eq(groups.id, userSentSub.groupId))
      .leftJoin(userReceivedSub, eq(groups.id, userReceivedSub.groupId))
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
