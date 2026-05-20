import type { NewSettlementEntity, SettlementEntity } from "./schema";
import type { DbType } from "../../configs/db";

export interface SettlementRepository {
  create(data: NewSettlementEntity, db?: DbType): Promise<SettlementEntity>;
  findById(id: string, db?: DbType): Promise<SettlementEntity | undefined>;
  findByGroup(groupId: string, db?: DbType): Promise<SettlementEntity[]>;
  findPaginatedByGroup(
    groupId: string,
    pagination: { limit: number; offset: number },
    db?: DbType,
  ): Promise<{
    items: (SettlementEntity & { senderName: string; receiverName: string })[];
    total: number;
  }>;
  softDelete(id: string, db?: DbType): Promise<SettlementEntity | undefined>;
}
