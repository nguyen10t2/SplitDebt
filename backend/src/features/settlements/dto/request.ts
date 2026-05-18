import { t } from "elysia";
import { enumRecord } from "../../../helpers";
import { currencyCode } from "../../enum";

export namespace SettlementRequestDto {
  export const ParamId = t.Object({
    id: t.String({ format: "uuid" }),
  });

  export const CreateSettlementModel = t.Object({
    amount: t.Number({ minimum: 1 }),
    currency: t.Enum(enumRecord(currencyCode.enumValues)),
    groupId: t.String({ format: "uuid" }),
    receiverId: t.String({ format: "uuid" }),
    senderId: t.String({ format: "uuid" }),
    settledAt: t.Optional(t.String({ format: "date-time" })),
  });

  export type CreateSettlementRequest = typeof CreateSettlementModel.static;
}
