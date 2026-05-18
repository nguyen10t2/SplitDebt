import type {
  ExpenseEntity,
  ExpenseShareEntity,
  NewExpenseEntity,
  NewExpenseShareEntity,
} from "./schema";
import type { DbType } from "../../configs/db";

export interface ExpenseRepository {
  create(data: NewExpenseEntity, db?: DbType): Promise<ExpenseEntity>;
  createShares(data: NewExpenseShareEntity[], db?: DbType): Promise<ExpenseShareEntity[]>;
  findById(id: string, db?: DbType): Promise<(ExpenseEntity & { payerName: string }) | undefined>;
  findByGroup(
    groupId: string,
    pagination?: { limit: number; offset: number },
    db?: DbType,
  ): Promise<{
    items: (ExpenseEntity & { payerName: string })[];
    total: number;
  }>;
  findByGroupWithShares(
    groupId: string,
    db?: DbType,
  ): Promise<(ExpenseEntity & { shares: ExpenseShareEntity[] })[]>;
  findSharesByExpense(
    expenseId: string,
    db?: DbType,
  ): Promise<(ExpenseShareEntity & { userName: string })[]>;
  softDelete(id: string, db?: DbType): Promise<ExpenseEntity | undefined>;
}
