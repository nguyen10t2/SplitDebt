import { Elysia } from "elysia";
import { userHandle } from "./features/users/handle";
import { groupHandle } from "./features/groups/handle";
import { expenseHandle } from "./features/expenses/handle";
import { settlementHandle } from "./features/settlements/handle";
import { errorHandle } from "./types/error";
import openapi from "@elysiajs/openapi";
import cors from "@elysiajs/cors";
import { security } from "./middlewares/security";
import { corsConfig } from "./configs/cors";
import { defaultLogger, logger } from "./utils/log";
import { get_env } from "./helpers";

const app = new Elysia()
  .use(defaultLogger)
  .use(openapi())
  .use(cors(corsConfig))
  .use(security)
  .use(errorHandle)
  .use(userHandle)
  .use(groupHandle)
  .use(expenseHandle)
  .use(settlementHandle)
  .get("/", () => ({
    message: "SplitDebt API is running",
    version: "1.0.0",
  }));

if (import.meta.main) {
  const port = parseInt(get_env("PORT", "3000"));
  app.listen(port, () => {
    logger.info({ port, url: `http://localhost:${port}` }, "Server is running");
  });
}
