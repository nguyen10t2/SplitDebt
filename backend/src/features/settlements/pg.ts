import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, type DbType } from "../../configs/db";
import type { SettlementRepository } from "./repository";
import { settlements, type NewSettlementEntity, type SettlementEntity } from "./schema";
import { users } from "../users/schema";

export class DrizzleSettlements implements SettlementRepository {
  private baseQuery(pool: DbType = db) {
    return pool;
  }

  async create(data: NewSettlementEntity, pool?: DbType): Promise<SettlementEntity> {
    const query = this.baseQuery(pool);
    const [result] = await query.insert(settlements).values(data).returning();
    return result;
  }

  async findById(id: string, pool?: DbType): Promise<SettlementEntity | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .select()
      .from(settlements)
      .where(and(eq(settlements.id, id), isNull(settlements.deletedAt)));
    return result;
  }

  async findByGroup(groupId: string, pool?: DbType): Promise<SettlementEntity[]> {
    const query = this.baseQuery(pool);
    return await query
      .select()
      .from(settlements)
      .where(and(eq(settlements.groupId, groupId), isNull(settlements.deletedAt)));
  }

  async findPaginatedByGroup(
    groupId: string,
    pagination: { limit: number; offset: number },
    pool?: DbType,
  ): Promise<{
    items: (SettlementEntity & { senderName: string; receiverName: string })[];
    total: number;
  }> {
    const query = this.baseQuery(pool);
    const senders = alias(users, "senders");
    const receivers = alias(users, "receivers");

    const [totalRes, items] = await Promise.all([
      query
        .select({ count: sql<number>`count(*)` })
        .from(settlements)
        .where(and(eq(settlements.groupId, groupId), isNull(settlements.deletedAt))),
      query
        .select({
          amount: settlements.amount,
          createdAt: settlements.createdAt,
          currency: settlements.currency,
          deletedAt: settlements.deletedAt,
          groupId: settlements.groupId,
          id: settlements.id,
          receiverId: settlements.receiverId,
          receiverName: receivers.fullName,
          senderId: settlements.senderId,
          senderName: senders.fullName,
          settledAt: settlements.settledAt,
          updatedAt: settlements.updatedAt,
        })
        .from(settlements)
        .innerJoin(senders, eq(settlements.senderId, senders.id))
        .innerJoin(receivers, eq(settlements.receiverId, receivers.id))
        .where(and(eq(settlements.groupId, groupId), isNull(settlements.deletedAt)))
        .orderBy(desc(settlements.settledAt))
        .limit(pagination.limit)
        .offset(pagination.offset),
    ]);

    return {
      items,
      total: Number(totalRes[0].count),
    };
  }

  async softDelete(id: string, pool?: DbType): Promise<SettlementEntity | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .update(settlements)
      .set({ deletedAt: new Date() })
      .where(and(eq(settlements.id, id), isNull(settlements.deletedAt)))
      .returning();
    return result;
  }
}
