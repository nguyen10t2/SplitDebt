import { t } from "elysia";
import { enumRecord } from "../../../helpers";
import { currencyCode, groupRoleEnum, Currency, GroupRole } from "../../enum";

export namespace GroupRequestDto {
  export const ParamId = t.Object({
    id: t.String({ format: "uuid" }),
  });

  export const CreateGroupModel = t.Object({
    defaultCurrency: t.Optional(
      t.Enum(enumRecord(currencyCode.enumValues), { default: Currency.VND }),
    ),
    description: t.Optional(t.String()),
    name: t.String({ maxLength: 255, minLength: 1 }),
  });

  export const JoinGroupModel = t.Object({
    code: t.String({ maxLength: 10, minLength: 4 }),
  });

  export const AddMemberModel = t.Object({
    role: t.Optional(t.Enum(enumRecord(groupRoleEnum.enumValues), { default: GroupRole.MEMBER })),
    userId: t.String({ format: "uuid" }),
  });

  export type CreateGroupRequest = typeof CreateGroupModel.static;
  export type AddMemberRequest = typeof AddMemberModel.static;
}
