import Elysia from "elysia";
import { userService } from "../../configs/common";
import { UserRequestDto } from "./dto/request";
import { ok } from "../../types/error";
import { REFRESH_TOKEN_EXPIRATION } from "../enum";
import { auth } from "../../middlewares/authentication";
import { ratelimit } from "../../middlewares/ratelimit";

export const userHandle = new Elysia({
  name: "userHandle",
  prefix: "/users",
  tags: ["users"],
})
  .decorate("userService", userService)
  .use(ratelimit)
  .post(
    "/request-otp",
    async ({ body, userService, status }) => {
      await userService.requestOtp(body.email);
      return status(200, ok("OTP sent successfully", null));
    },
    {
      body: UserRequestDto.RequestOtpModel,
      rateLimit: {
        max: 5,
        duration: 60000,
      },
    },
  )
  .post(
    "/signup",
    async ({ body, userService, status }) => {
      const user = await userService.signUp(body);
      return status(201, ok("User created successfully", user));
    },
    {
      body: UserRequestDto.SignUpModel,
      rateLimit: {
        max: 5,
        duration: 60000,
      },
    },
  )
  .post(
    "/forgot-password/otp",
    async ({ body, userService, status }) => {
      await userService.requestForgotPasswordOtp(body.email);
      return status(200, ok("OTP sent successfully", null));
    },
    {
      body: UserRequestDto.ForgotPasswordOtpModel,
      rateLimit: { max: 3, duration: 60000 },
    },
  )
  .post(
    "/forgot-password/reset",
    async ({ body, userService, status }) => {
      await userService.resetPassword(body);
      return status(200, ok("Password reset successfully", null));
    },
    { body: UserRequestDto.ResetPasswordModel },
  )
  .post(
    "/signin",
    async ({ body, userService, status, cookie: { refreshCookie } }) => {
      const { accessToken, refreshToken } = await userService.signIn(body);
      refreshCookie.path = "/";
      refreshCookie.httpOnly = true;
      refreshCookie.secure = Bun.env["NODE_ENV"] === "production";
      refreshCookie.sameSite = "strict";
      refreshCookie.expires = new Date(Date.now() + REFRESH_TOKEN_EXPIRATION);
      refreshCookie.value = refreshToken; // Ensure value is set
      return status(200, ok("User signed in successfully", { accessToken }));
    },
    {
      body: UserRequestDto.SignInModel,
      rateLimit: {
        max: 10,
        duration: 60000,
      },
    },
  )
  .post("/refresh", async ({ userService, cookie: { refreshCookie }, status }) => {
    const { accessToken, refreshToken } = await userService.refresh(
      refreshCookie.value as string | undefined,
    );
    refreshCookie.value = refreshToken;
    refreshCookie.expires = new Date(Date.now() + REFRESH_TOKEN_EXPIRATION);
    return status(200, ok("Token refreshed successfully", { accessToken }));
  })
  .post("/signout", async ({ userService, cookie: { refreshCookie } }) => {
    await userService.signOut(refreshCookie.value as string | undefined);
    refreshCookie.remove();
    return ok("User signed out successfully");
  })
  .use(auth)
  .get("/me", async ({ userService, user, status }) => {
    const userData = await userService.findById(user.sub);
    return status(200, ok("User found successfully", userData));
  })
  .patch(
    "/me",
    async ({ userService, user, body, status }) => {
      const updatedUser = await userService.update(user.sub, body);
      return status(200, ok("User updated successfully", updatedUser));
    },
    {
      body: UserRequestDto.UpdateUserModel,
    },
  )
  .post(
    "/me/password",
    async ({ userService, user, body, status }) => {
      await userService.changePassword(user.sub, body);
      return status(200, ok("Password changed successfully", null));
    },
    {
      body: UserRequestDto.ChangePasswordModel,
      rateLimit: {
        max: 5,
        duration: 60000,
      },
    },
  )
  .get(
    "/id/:id",
    async ({ params, userService, status }) => {
      const user = await userService.findById(params.id);
      return status(200, ok("User found successfully", user));
    },
    {
      params: UserRequestDto.ParamId,
    },
  )
  .get("/email/:email", async ({ params, userService }) => {
    const user = await userService.findByEmail(params.email);
    return ok("User found successfully", user);
  });
