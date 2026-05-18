import {
  drizzle,
  type PostgresJsQueryResultHKT,
} from "drizzle-orm/postgres-js";
import { get_env } from "../helpers";
import type { PgTransaction } from "drizzle-orm/pg-core";
import * as usersSchema from "../features/users/schema";
import * as groupsSchema from "../features/groups/schema";
import * as expensesSchema from "../features/expenses/schema";
import * as settlementsSchema from "../features/settlements/schema";
import { logger } from "../utils/log";

const dbUrl = get_env("DATABASE_URL");
const isDev = get_env("NODE_ENV", "development") === "development";

export const schema = {
  ...usersSchema,
  ...groupsSchema,
  ...expensesSchema,
  ...settlementsSchema,
};

export const db = drizzle(dbUrl, {
  schema,
  logger: isDev
    ? {
        logQuery(query, params) {
          logger.debug({ query, params }, "SQL Execute");
        },
      }
    : false,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DbType =
  | typeof db
  | PgTransaction<PostgresJsQueryResultHKT, typeof schema, any>;
