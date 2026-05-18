import { t } from "elysia";
import { currencyCode } from "../../enum";
import { enumRecord } from "../../../helpers";

export namespace UserResponseDto {
  export const UserModel = t.Object({
    createdAt: t.Date(),
    email: t.String({ format: "email" }),
    fullName: t.String(),
    id: t.String({ format: "uuid" }),
    isActive: t.Boolean(),
    phone: t.Optional(t.String()),
    preferredCurrency: t.Enum(enumRecord(currencyCode.enumValues)),
    updatedAt: t.Date(),
  });

  export type UserResponse = typeof UserModel.static;
}
