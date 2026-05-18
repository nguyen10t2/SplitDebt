import type { ExpenseEntity, ExpenseShareEntity } from "../schema";
import type { ExpenseResponseDto } from "./response";

export class ExpenseMapper {
  static toResponse(
    entity: ExpenseEntity & { payerName?: string },
    shares?: (ExpenseShareEntity & { userName?: string })[],
  ): ExpenseResponseDto.ExpenseResponse {
    return {
      amount: entity.amount,
      createdAt: entity.createdAt,
      createdById: entity.createdById,
      currency: entity.currency,
      description: entity.description,
      expenseDate: entity.expenseDate,
      groupId: entity.groupId,
      id: entity.id,
      payerId: entity.payerId,
      payerName: entity.payerName,
      shares: shares ? shares.map((s) => this.toShareResponse(s)) : undefined,
      splitType: entity.splitType,
      updatedAt: entity.updatedAt,
    };
  }

  static toShareResponse(
    entity: ExpenseShareEntity & { userName?: string },
  ): ExpenseResponseDto.ExpenseShareResponse {
    return {
      createdAt: entity.createdAt,
      expenseId: entity.expenseId,
      id: entity.id,
      shareAmount: entity.shareAmount,
      sharePercentage: entity.sharePercentage,
      updatedAt: entity.updatedAt,
      userId: entity.userId,
      userName: entity.userName,
    };
  }
}
