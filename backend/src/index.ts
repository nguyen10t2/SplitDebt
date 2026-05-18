import { Elysia } from "elysia";
import { userHandle } from "./features/users/handle";
import { groupHandle } from "./features/groups/handle";
import { expenseHandle } from "./features/expenses/handle";
import { settlementHandle } from "./features/settlements/handle";
import { errorHandle } from "./types/error";
import openapi from "@elysiajs/openapi";
import cors from "@elysiajs/cors";
import { corsConfig } from "./configs/cors";
import { defaultLogger, logger } from "./utils/log";

const app = new Elysia()
  .use(defaultLogger)
  .use(openapi())
  .use(cors(corsConfig))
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
  app.listen(3000, () => {
    logger.info(
      { port: 3000, url: "http://localhost:3000" },
      "Server is running",
    );
  });
}
