import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, type DbType } from "../../configs/db";
import type { ExpenseRepository } from "./repository";
import {
  expenseShares,
  expenses,
  type ExpenseEntity,
  type ExpenseShareEntity,
  type NewExpenseEntity,
  type NewExpenseShareEntity,
} from "./schema";
import { users } from "../users/schema";
import AppError from "../../types/error";

export class DrizzleExpenses implements ExpenseRepository {
  private baseQuery(pool: DbType = db) {
    return pool;
  }

  async create(data: NewExpenseEntity, pool?: DbType): Promise<ExpenseEntity> {
    const query = this.baseQuery(pool);
    const [result] = await query.insert(expenses).values(data).returning();
    return result;
  }

  async createShares(
    data: NewExpenseShareEntity[],
    pool?: DbType,
  ): Promise<ExpenseShareEntity[]> {
    const query = this.baseQuery(pool);
    try {
      return await query.insert(expenseShares).values(data).returning();
    } catch (error: any) {
      if (error.code === "23505") {
        throw AppError.Conflict(
          "One or more users already have a share in this expense",
        );
      }
      throw error;
    }
  }

  async findById(
    id: string,
    pool?: DbType,
  ): Promise<(ExpenseEntity & { payerName: string }) | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .select({
        amount: expenses.amount,
        createdAt: expenses.createdAt,
        createdById: expenses.createdById,
        currency: expenses.currency,
        deletedAt: expenses.deletedAt,
        description: expenses.description,
        expenseDate: expenses.expenseDate,
        groupId: expenses.groupId,
        id: expenses.id,
        payerId: expenses.payerId,
        payerName: users.fullName,
        splitType: expenses.splitType,
        updatedAt: expenses.updatedAt,
      })
      .from(expenses)
      .innerJoin(users, eq(expenses.payerId, users.id))
      .where(and(eq(expenses.id, id), isNull(expenses.deletedAt)));
    return result;
  }

  async findByGroup(
    groupId: string,
    pagination: { limit: number; offset: number } = { limit: 20, offset: 0 },
    pool?: DbType,
  ): Promise<{
    items: (ExpenseEntity & { payerName: string })[];
    total: number;
  }> {
    const query = this.baseQuery(pool);

    const [totalRes, items] = await Promise.all([
      query
        .select({ count: sql<number>`count(*)` })
        .from(expenses)
        .where(and(eq(expenses.groupId, groupId), isNull(expenses.deletedAt))),
      query
        .select({
          amount: expenses.amount,
          createdAt: expenses.createdAt,
          createdById: expenses.createdById,
          currency: expenses.currency,
          deletedAt: expenses.deletedAt,
          description: expenses.description,
          expenseDate: expenses.expenseDate,
          groupId: expenses.groupId,
          id: expenses.id,
          payerId: expenses.payerId,
          payerName: users.fullName,
          splitType: expenses.splitType,
          updatedAt: expenses.updatedAt,
        })
        .from(expenses)
        .innerJoin(users, eq(expenses.payerId, users.id))
        .where(and(eq(expenses.groupId, groupId), isNull(expenses.deletedAt)))
        .orderBy(desc(expenses.expenseDate))
        .limit(pagination.limit)
        .offset(pagination.offset),
    ]);

    return {
      items,
      total: Number(totalRes[0].count),
    };
  }

  async findByGroupWithShares(
    groupId: string,
    pool?: DbType,
  ): Promise<(ExpenseEntity & { shares: ExpenseShareEntity[] })[]> {
    const query = this.baseQuery(pool);

    // Using query.expenses.findMany for efficient relational fetching if possible
    // But since we use the repo pattern with specific schema, we can also just fetch and group
    const expensesList = await query
      .select()
      .from(expenses)
      .where(and(eq(expenses.groupId, groupId), isNull(expenses.deletedAt)))
      .orderBy(desc(expenses.expenseDate));

    if (expensesList.length === 0) {
      return [];
    }

    const expenseIds = expensesList.map((e) => e.id);

    const allShares = await query
      .select()
      .from(expenseShares)
      .where(inArray(expenseShares.expenseId, expenseIds));

    const sharesMap = new Map<string, ExpenseShareEntity[]>();
    allShares.forEach((s) => {
      const list = sharesMap.get(s.expenseId) || [];
      list.push(s);
      sharesMap.set(s.expenseId, list);
    });

    return expensesList.map((e) => ({
      ...e,
      shares: sharesMap.get(e.id) || [],
    }));
  }

  async findSharesByExpense(
    expenseId: string,
    pool?: DbType,
  ): Promise<(ExpenseShareEntity & { userName: string })[]> {
    const query = this.baseQuery(pool);
    return query
      .select({
        createdAt: expenseShares.createdAt,
        expenseId: expenseShares.expenseId,
        id: expenseShares.id,
        shareAmount: expenseShares.shareAmount,
        sharePercentage: expenseShares.sharePercentage,
        updatedAt: expenseShares.updatedAt,
        userId: expenseShares.userId,
        userName: users.fullName,
      })
      .from(expenseShares)
      .innerJoin(users, eq(expenseShares.userId, users.id))
      .where(eq(expenseShares.expenseId, expenseId));
  }

  async softDelete(
    id: string,
    pool?: DbType,
  ): Promise<ExpenseEntity | undefined> {
    const query = this.baseQuery(pool);
    const [result] = await query
      .update(expenses)
      .set({ deletedAt: new Date() })
      .where(and(eq(expenses.id, id), isNull(expenses.deletedAt)))
      .returning();
    return result;
  }
}
