import { t } from "elysia";
import { currencyCode, groupRoleEnum } from "../../enum";
import { enumRecord } from "../../../helpers";

export namespace GroupResponseDto {
  export const GroupModel = t.Object({
    createdAt: t.Date(),
    defaultCurrency: t.Enum(enumRecord(currencyCode.enumValues)),
    description: t.Nullable(t.String()),
    id: t.String({ format: "uuid" }),
    inviteCode: t.Nullable(t.String()),
    name: t.String(),
    updatedAt: t.Date(),
    userBalance: t.Optional(t.Number()),
  });

  export const GroupMemberModel = t.Object({
    fullName: t.String(),
    groupId: t.String({ format: "uuid" }),
    joinedAt: t.Date(),
    role: t.Enum(enumRecord(groupRoleEnum.enumValues)),
    userId: t.String({ format: "uuid" }),
  });

  export type GroupResponse = typeof GroupModel.static;
  export type GroupMemberResponse = typeof GroupMemberModel.static;
}
