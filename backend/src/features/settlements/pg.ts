import { and, eq, isNull } from "drizzle-orm";
import { db, type DbType } from "../../configs/db";
import type { SettlementRepository } from "./repository";
import { settlements, type NewSettlementEntity, type SettlementEntity } from "./schema";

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
