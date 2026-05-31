import Elysia from "elysia";
import { userService } from "../../configs/common";
import { UserRequestDto } from "./dto/request";
import { ok } from "../../types/error";
import { REFRESH_TOKEN_EXPIRATION } from "../enum";
import { auth } from "../../middlewares/authentication";
import { ratelimit } from "../../middlewares/ratelimit";
import {
  getGoogleOAuth,
  generateState,
  generateCodeVerifier,
} from "../../utils/oauth";
import { logger } from "../../utils/log";
import { get_env } from "../../helpers";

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
  .post(
    "/refresh",
    async ({ userService, cookie: { refreshCookie }, status }) => {
      const { accessToken, refreshToken } = await userService.refresh(
        refreshCookie.value as string | undefined,
      );
      refreshCookie.value = refreshToken;
      refreshCookie.expires = new Date(Date.now() + REFRESH_TOKEN_EXPIRATION);
      return status(200, ok("Token refreshed successfully", { accessToken }));
    },
  )
  .post("/signout", async ({ userService, cookie: { refreshCookie } }) => {
    await userService.signOut(refreshCookie.value as string | undefined);
    refreshCookie.remove();
    return ok("User signed out successfully");
  })
  .get(
    "/auth/google",
    async ({
      cookie: { google_oauth_state, google_oauth_code_verifier },
      redirect,
    }) => {
      const googleOAuth = getGoogleOAuth();
      const state = generateState();
      const codeVerifier = generateCodeVerifier();

      // Create authorization url
      const url = googleOAuth.createAuthorizationURL(state, codeVerifier, [
        "openid",
        "profile",
        "email",
      ]);

      // Set cookies for validation in callback
      const cookieOptions = {
        path: "/",
        httpOnly: true,
        secure: Bun.env["NODE_ENV"] === "production",
        maxAge: 60 * 10, // 10 minutes
        sameSite: "lax" as const,
      };

      google_oauth_state.value = state;
      Object.assign(google_oauth_state, cookieOptions);

      google_oauth_code_verifier.value = codeVerifier;
      Object.assign(google_oauth_code_verifier, cookieOptions);

      logger.info({ url: url.href }, "Redirecting to Google OAuth");
      return redirect(url.href);
    },
  )
  .get(
    "/auth/google/callback",
    async ({
      request,
      userService,
      cookie: { google_oauth_state, google_oauth_code_verifier, refreshCookie },
      status,
      redirect,
    }) => {
      const googleOAuth = getGoogleOAuth();
      const url = new URL(request.url);
      const code = url.searchParams.get("code");
      const state = url.searchParams.get("state");

      const storedState = google_oauth_state.value;
      const storedCodeVerifier = google_oauth_code_verifier.value;

      if (
        !code ||
        !state ||
        !storedState ||
        !storedCodeVerifier ||
        state !== storedState
      ) {
        logger.warn("Invalid Google OAuth callback parameters");
        return status(401, "Invalid OAuth request");
      }

      try {
        const tokens = await googleOAuth.validateAuthorizationCode(
          code,
          storedCodeVerifier as string,
        );

        const googleUserResponse = await fetch(
          "https://openidconnect.googleapis.com/v1/userinfo",
          {
            headers: {
              Authorization: `Bearer ${tokens.accessToken()}`,
            },
          },
        );

        if (!googleUserResponse.ok) {
          throw new Error("Failed to fetch user info from Google");
        }

        const googleUser = (await googleUserResponse.json()) as {
          sub: string;
          name: string;
          given_name: string;
          picture: string;
          email: string;
          email_verified: boolean;
        };

        const { accessToken, refreshToken } =
          await userService.signInWithGoogle(
            googleUser.sub,
            googleUser.email,
            googleUser.name,
            googleUser.picture,
          );

        // Clean up OAuth cookies
        google_oauth_state.remove();
        google_oauth_code_verifier.remove();

        // Set refresh token cookie
        refreshCookie.path = "/";
        refreshCookie.httpOnly = true;
        refreshCookie.secure = Bun.env["NODE_ENV"] === "production";
        refreshCookie.sameSite = "strict";
        refreshCookie.expires = new Date(Date.now() + REFRESH_TOKEN_EXPIRATION);
        refreshCookie.value = refreshToken;

        // Redirect to frontend with access token in hash fragment or query (or let frontend fetch it)
        // Best practice for SPA is usually redirecting back and letting frontend call a session endpoint,
        // But since we need to pass the access token, we can pass it via a short-lived query param or hash.
        // Another common way is redirecting to frontend which then exchanges an auth code, but we just did that.
        // Let's pass it in the hash fragment.
        const frontendUrl = get_env("FRONTEND_URL", "http://localhost:5173");
        return redirect(`${frontendUrl}/login?token=${accessToken}`);
      } catch (e: any) {
        logger.error({ error: e.message }, "Google OAuth error");
        return status(500, "Authentication failed");
      }
    },
  )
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
