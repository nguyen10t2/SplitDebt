import { t } from "elysia";
import { enumRecord } from "../../../helpers";
import { currencyCode, Currency } from "../../enum";

export namespace UserRequestDto {
  export const ParamId = t.Object({
    id: t.String({ format: "uuid" }),
  });

  export const RequestOtpModel = t.Object({
    email: t.String({ format: "email" }),
  });

  export const SignUpModel = t.Object({
    email: t.String({ format: "email" }),
    fullName: t.String({ minLength: 1 }),
    password: t.String({ minLength: 6 }),
    otp: t.String({ minLength: 6, maxLength: 6 }),
  });

  export const SignInModel = t.Object({
    email: t.String({ format: "email" }),
    password: t.String({ minLength: 6 }),
  });

  export const ChangePasswordModel = t.Object({
    oldPassword: t.String({ minLength: 6 }),
    newPassword: t.String({ minLength: 6 }),
  });

  export const ForgotPasswordOtpModel = t.Object({
    email: t.String({ format: "email" }),
  });

  export const ResetPasswordModel = t.Object({
    email: t.String({ format: "email" }),
    otp: t.String({ minLength: 6, maxLength: 6 }),
    newPassword: t.String({ minLength: 6 }),
  });

  export const CreateUserModel = t.Object({
    email: t.String({ format: "email" }),
    fullName: t.String({ minLength: 1 }),
    password: t.String({ minLength: 6 }),
    phone: t.Optional(t.String()),
    preferredCurrency: t.Optional(
      t.Enum(enumRecord(currencyCode.enumValues), { default: Currency.VND }),
    ),
  });

  export const UpdateUserModel = t.Partial(
    t.Object({
      fullName: t.String({ minLength: 1 }),
      isActive: t.Boolean(),
      phone: t.String(),
      preferredCurrency: t.Enum(enumRecord(currencyCode.enumValues)),
    }),
  );

  export type CreateUserRequest = typeof CreateUserModel.static;
  export type UpdateUserRequest = typeof UpdateUserModel.static;
  export type SignUpRequest = typeof SignUpModel.static;
  export type SignInRequest = typeof SignInModel.static;
  export type ChangePasswordRequest = typeof ChangePasswordModel.static;
  export type ResetPasswordRequest = typeof ResetPasswordModel.static;
}
