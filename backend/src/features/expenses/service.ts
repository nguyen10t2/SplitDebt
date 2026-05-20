import type { ExpenseResponseDto } from "./dto/response";
import type { ExpenseRequestDto } from "./dto/request";
import { ExpenseMapper } from "./dto/map";
import type { ExpenseRepository } from "./repository";
import type { GroupRepository } from "../groups/repository";
import { db } from "../../configs/db";
import AppError from "../../types/error";
import { type SharedDto } from "../../types/shared";
import { logger } from "../../utils/log";
import { SplitType } from "../enum";
import type { CacheStore } from "../../utils/cache";

type ExpenseResponse = ExpenseResponseDto.ExpenseResponse;

export class ExpenseService {
  constructor(
    private readonly expenseRepo: ExpenseRepository,
    private readonly groupRepo: GroupRepository,
    private readonly cache: CacheStore,
  ) {}

  async create(
    data: ExpenseRequestDto.CreateExpenseRequest,
    createdById: string,
  ): Promise<ExpenseResponse> {
    // 1. Validation: Kiểm tra nhóm tồn tại và người dùng thuộc nhóm
    const members = await this.groupRepo.findMembers(data.groupId);
    const memberIds = new Set(members.map((m) => m.userId));

    if (!memberIds.has(createdById)) {
      throw AppError.Forbidden("You are not a member of this group");
    }

    if (!memberIds.has(data.payerId)) {
      throw AppError.BadRequest("PAYER_NOT_IN_GROUP");
    }

    for (const share of data.shares) {
      if (!memberIds.has(share.userId)) {
        throw AppError.BadRequest(
          JSON.stringify({ key: "USER_NOT_IN_GROUP", params: { userId: share.userId } }),
        );
      }
    }

    // 2. Transaction: Tạo expense và shares
    return await db.transaction(async (tx) => {
      const expense = await this.expenseRepo.create(
        {
          amount: data.amount,
          createdById,
          currency: data.currency,
          description: data.description,
          expenseDate: data.expenseDate ? new Date(data.expenseDate) : new Date(),
          groupId: data.groupId,
          payerId: data.payerId,
          splitType: data.splitType ?? SplitType.EQUAL,
        },
        tx,
      );

      const shares = await this.expenseRepo.createShares(
        data.shares.map((share) => ({
          expenseId: expense.id,
          shareAmount: share.shareAmount,
          sharePercentage: share.sharePercentage ?? null,
          userId: share.userId,
        })),
        tx,
      );

      // Invalidate group summary cache
      await this.cache.delete(`group_summary:${data.groupId}`);

      logger.info(
        {
          amount: expense.amount,
          createdById,
          currency: expense.currency,
          description: expense.description,
          expenseId: expense.id,
          groupId: expense.groupId,
        },
        "Expense created",
      );
      return ExpenseMapper.toResponse(expense, shares);
    });
  }

  async findById(id: string, currentUserId?: string): Promise<ExpenseResponse> {
    const expense = await this.expenseRepo.findById(id);
    if (!expense) {
      throw AppError.NotFound("EXPENSE_NOT_FOUND");
    }

    if (currentUserId) {
      await this.ensureMembership(expense.groupId, currentUserId);
    }

    const shares = await this.expenseRepo.findSharesByExpense(id);
    return ExpenseMapper.toResponse(expense, shares);
  }

  async findByGroup(
    groupId: string,
    currentUserId: string,
    pagination: SharedDto.PaginationRequest = { limit: 20, page: 1 },
  ): Promise<SharedDto.Paginated<ExpenseResponse>> {
    await this.ensureMembership(groupId, currentUserId);

    const limit = pagination.limit ?? 20;
    const page = pagination.page ?? 1;
    const offset = (page - 1) * limit;

    const { items, total } = await this.expenseRepo.findByGroup(groupId, {
      limit,
      offset,
    });

    return {
      items: items.map((e) => ExpenseMapper.toResponse(e)),
      meta: {
        limit,
        page,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async deleteExpense(id: string, currentUserId: string): Promise<void> {
    const expense = await this.expenseRepo.findById(id);
    if (!expense) {
      throw AppError.NotFound("EXPENSE_NOT_FOUND");
    }

    const members = await this.groupRepo.findMembers(expense.groupId);
    const member = members.find((m) => m.userId === currentUserId);

    if (!member) {
      throw AppError.Forbidden("You are not a member of this group");
    }

    // Only creator or admin can delete
    if (expense.createdById !== currentUserId && member.role !== "ADMIN") {
      throw AppError.Forbidden("You do not have permission to delete this expense");
    }

    await this.expenseRepo.softDelete(id);
    
    // Invalidate group summary cache
    await this.cache.delete(`group_summary:${expense.groupId}`);
    
    logger.info({ expenseId: id, deletedBy: currentUserId }, "Expense deleted");
  }

  private async ensureMembership(groupId: string, userId: string): Promise<void> {
    const members = await this.groupRepo.findMembers(groupId);
    const isMember = members.some((m) => m.userId === userId);
    if (!isMember) {
      throw AppError.Forbidden("You are not a member of this group");
    }
  }
}
