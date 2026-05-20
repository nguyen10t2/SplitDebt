import { t } from "elysia";
import { enumRecord } from "../../../helpers";
import { currencyCode, splitType, SplitType } from "../../enum";

export namespace ExpenseRequestDto {
  export const ParamId = t.Object({
    id: t.String({ format: "uuid" }),
  });

  export const ShareModel = t.Object({
    shareAmount: t.Number({ minimum: 0 }),
    sharePercentage: t.Optional(t.Number({ maximum: 10000, minimum: 0 })),
    userId: t.String({ format: "uuid" }),
  });

  export const CreateExpenseModel = t.Object({
    amount: t.Number({ minimum: 1 }),
    currency: t.Enum(enumRecord(currencyCode.enumValues)),
    description: t.String({ maxLength: 255, minLength: 1 }),
    expenseDate: t.Optional(t.String({ format: "date-time" })),
    groupId: t.String({ format: "uuid" }),
    payerId: t.String({ format: "uuid" }),
    shares: t.Array(ShareModel),
    splitType: t.Optional(t.Enum(enumRecord(splitType.enumValues), { default: SplitType.EQUAL })),
  });

  export type CreateExpenseRequest = typeof CreateExpenseModel.static;
  export type ShareRequest = typeof ShareModel.static;
}
