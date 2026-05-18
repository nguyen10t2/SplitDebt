import Elysia from "elysia";
import { expenseService } from "../../configs/common";
import { ExpenseRequestDto } from "./dto/request";
import { ok } from "../../types/error";
import { auth } from "../../middlewares/authentication";
import { SharedDto } from "../../types/shared";

export const expenseHandle = new Elysia({
  name: "expenseHandle",
  prefix: "/expenses",
  tags: ["expenses"],
})
  .use(auth)
  .decorate("expenseService", expenseService)
  .post(
    "/",
    async ({ body, expenseService, status, user }) => {
      // Use authenticated user ID from JWT
      const createdById = user.sub;

      const expense = await expenseService.create(body, createdById);
      return status(201, ok("Expense created successfully", expense));
    },
    {
      body: ExpenseRequestDto.CreateExpenseModel,
    },
  )
  .get(
    "/:id",
    async ({ params, expenseService }) => {
      const expense = await expenseService.findById(params.id);
      return ok("Expense found successfully", expense);
    },
    {
      params: ExpenseRequestDto.ParamId,
    },
  )
  .get(
    "/group/:id",
    async ({ params, expenseService, query }) => {
      const expenses = await expenseService.findByGroup(params.id, query);
      return ok("Expenses for group retrieved successfully", expenses);
    },
    {
      params: ExpenseRequestDto.ParamId,
      query: SharedDto.PaginationQuery,
    },
  )
  .delete(
    "/:id",
    async ({ params, expenseService }) => {
      await expenseService.deleteExpense(params.id);
      return ok("Expense deleted successfully");
    },
    {
      params: ExpenseRequestDto.ParamId,
    },
  );
