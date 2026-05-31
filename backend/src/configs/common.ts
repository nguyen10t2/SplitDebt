import Redis from "ioredis";
import { DrizzleExpenses } from "../features/expenses/pg";
import { ExpenseService } from "../features/expenses/service";
import { DrizzleGroups } from "../features/groups/pg";
import { GroupService } from "../features/groups/service";
import { DrizzleSettlements } from "../features/settlements/pg";
import { SettlementService } from "../features/settlements/service";
import { DrizzleUsers } from "../features/users/pg";
import { UserService } from "../features/users/service";
import { RedisCache } from "../utils/cache";
import { get_env } from "../helpers";

const userRepository = new DrizzleUsers();
const expenseRepository = new DrizzleExpenses();
const groupRepository = new DrizzleGroups();
const settlementRepository = new DrizzleSettlements();

const redisClient = new Redis(get_env("REDIS_URL"));
const cache = new RedisCache(redisClient);

export const userService = new UserService(userRepository, cache);

export const groupService = new GroupService(
  groupRepository,
  expenseRepository,
  settlementRepository,
  userRepository,
  cache,
);

export const expenseService = new ExpenseService(expenseRepository, groupRepository, cache);

export const settlementService = new SettlementService(
  settlementRepository,
  groupRepository,
  cache,
);
