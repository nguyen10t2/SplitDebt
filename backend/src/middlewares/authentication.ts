import Elysia from "elysia";
import JWT from "../utils/jwt";
import { logger } from "../utils/log";

export const auth = new Elysia({
  name: "auth",
})
  .derive(async ({ headers, status }) => {
    const authHeader = headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      logger.warn(
        {
          headers: {
            ...headers,
            authorization: authHeader ? "Bearer ***" : undefined,
          },
        },
        "Missing or invalid Authorization header",
      );
      return status(401, "Invalid or expired token");
    }

    const token = authHeader.slice(7);
    try {
      const payload = await JWT.verifyAccessToken(token);
      return { user: payload };
    } catch (error) {
      logger.warn(
        { error, token: token.slice(0, 10) + "..." },
        "Token verification failed",
      );
      return status(401, "Invalid or expired token");
    }
  })
  .as("scoped");
