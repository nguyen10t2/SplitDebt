import { t } from "elysia";
import { currencyCode } from "../../enum";
import { enumRecord } from "../../../helpers";

export namespace SettlementResponseDto {
  export const SettlementModel = t.Object({
    amount: t.Number(),
    createdAt: t.Date(),
    currency: t.Enum(enumRecord(currencyCode.enumValues)),
    groupId: t.String({ format: "uuid" }),
    id: t.String({ format: "uuid" }),
    receiverId: t.String({ format: "uuid" }),
    receiverName: t.Optional(t.String()),
    senderId: t.String({ format: "uuid" }),
    senderName: t.Optional(t.String()),
    settledAt: t.Date(),
  });

  export type SettlementResponse = typeof SettlementModel.static;
}
