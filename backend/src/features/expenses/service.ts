import type { ExpenseResponseDto } from "./dto/response";
import type { ExpenseRequestDto } from "./dto/request";
import { ExpenseMapper } from "./dto/map";
import type { ExpenseRepository } from "./repository";
import type { GroupRepository } from "../groups/repository";
import { db } from "../../configs/db";
import AppError from "../../types/error";
import { type SharedDto } from "../../types/shared";
import { logger } from "../../utils/log";

type ExpenseResponse = ExpenseResponseDto.ExpenseResponse;

export class ExpenseService {
  constructor(
    private readonly expenseRepo: ExpenseRepository,
    private readonly groupRepo: GroupRepository,
  ) {}

  async create(
    data: ExpenseRequestDto.CreateExpenseRequest,
    createdById: string,
  ): Promise<ExpenseResponse> {
    // 1. Validation: Kiểm tra nhóm tồn tại và người dùng thuộc nhóm
    const members = await this.groupRepo.findMembers(data.groupId);
    const memberIds = new Set(members.map((m) => m.userId));

    if (!memberIds.has(data.payerId)) {
      throw AppError.BadRequest("Người trả tiền không thuộc nhóm này");
    }

    for (const share of data.shares) {
      if (!memberIds.has(share.userId)) {
        throw AppError.BadRequest(
          `Người dùng ${share.userId} không thuộc nhóm này`,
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
          expenseDate: data.expenseDate
            ? new Date(data.expenseDate)
            : new Date(),
          groupId: data.groupId,
          payerId: data.payerId,
          splitType: data.splitType ?? "EQUAL",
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

  async findById(id: string): Promise<ExpenseResponse> {
    const [expense, shares] = await Promise.all([
      this.expenseRepo.findById(id),
      this.expenseRepo.findSharesByExpense(id),
    ]);

    if (!expense) {
      throw AppError.NotFound("Hóa đơn không tồn tại");
    }

    return ExpenseMapper.toResponse(expense, shares);
  }

  async findByGroup(
    groupId: string,
    pagination: SharedDto.PaginationRequest = { limit: 20, page: 1 },
  ): Promise<SharedDto.Paginated<ExpenseResponse>> {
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

  async deleteExpense(id: string): Promise<void> {
    const result = await this.expenseRepo.softDelete(id);
    if (!result) {
      throw AppError.NotFound("Hóa đơn không tồn tại hoặc đã bị xóa");
    }
    logger.info({ expenseId: id }, "Expense deleted");
  }
}
