import { t } from "elysia";
import { currencyCode, splitType } from "../../enum";
import { enumRecord } from "../../../helpers";

export namespace ExpenseResponseDto {
  export const ExpenseShareModel = t.Object({
    createdAt: t.Date(),
    expenseId: t.String({ format: "uuid" }),
    id: t.String({ format: "uuid" }),
    shareAmount: t.Number(),
    sharePercentage: t.Nullable(t.Number()),
    updatedAt: t.Date(),
    userId: t.String({ format: "uuid" }),
    userName: t.Optional(t.String()),
  });

  export const ExpenseModel = t.Object({
    amount: t.Number(),
    createdAt: t.Date(),
    createdById: t.String({ format: "uuid" }),
    currency: t.Enum(enumRecord(currencyCode.enumValues)),
    description: t.String(),
    expenseDate: t.Date(),
    groupId: t.String({ format: "uuid" }),
    id: t.String({ format: "uuid" }),
    payerId: t.String({ format: "uuid" }),
    payerName: t.Optional(t.String()),
    shares: t.Optional(t.Array(ExpenseShareModel)),
    splitType: t.Enum(enumRecord(splitType.enumValues)),
    updatedAt: t.Date(),
  });

  export type ExpenseResponse = typeof ExpenseModel.static;
  export type ExpenseShareResponse = typeof ExpenseShareModel.static;
}
