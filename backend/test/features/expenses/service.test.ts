import { beforeEach, describe, expect, mock, test } from "bun:test";
import { ExpenseService } from "../../../src/features/expenses/service";

mock.module("../../../src/configs/db", () => ({
  db: {
    transaction: mock((callback: any) => callback({})),
  },
}));

describe("ExpenseService - High Coverage", () => {
  let expenseService: ExpenseService;
  let mockExpenseRepo: any;
  let mockGroupRepo: any;
  let mockCache: any;

  beforeEach(() => {
    mockExpenseRepo = {
      create: mock(),
      createShares: mock(),
      findByGroup: mock(),
      findByGroupWithShares: mock(),
      findById: mock(),
      findSharesByExpense: mock(),
      softDelete: mock(),
    };
    mockGroupRepo = {
      findMembers: mock(),
    };
    mockCache = {
      get: mock(),
      set: mock(),
      delete: mock(),
    };
    expenseService = new ExpenseService(mockExpenseRepo, mockGroupRepo, mockCache);
  });

  describe("createExpense", () => {
    test("should successfully create expense with shares", async () => {
      const data: any = {
        amount: 100,
        currency: "VND",
        description: "Test",
        groupId: "g1",
        payerId: "u1",
        shares: [
          { shareAmount: 50, userId: "u1" },
          { shareAmount: 50, userId: "u2" },
        ],
      };
      mockGroupRepo.findMembers.mockResolvedValue([
        { userId: "u1", fullName: "U1" },
        { userId: "u2", fullName: "U2" },
      ]);
      mockExpenseRepo.create.mockResolvedValue({
        id: "e1",
        ...data,
        expenseDate: new Date(),
        createdAt: new Date(),
      });
      mockExpenseRepo.createShares.mockResolvedValue([
        { id: "s1", userId: "u1", userName: "U1" },
        { id: "s2", userId: "u2", userName: "U2" },
      ]);

      const res = await expenseService.create(data, "u1");
      expect(res.id).toBe("e1");
      expect(mockCache.delete).toHaveBeenCalled();
    });

    test("should fail if payer is not in group", async () => {
      mockGroupRepo.findMembers.mockResolvedValue([{ userId: "u2" }]);
      expect(
        expenseService.create({ groupId: "g1", payerId: "u1", shares: [] } as any, "u2"),
      ).rejects.toThrow("PAYER_NOT_IN_GROUP");
    });

    test("should fail if a participant is not in group", async () => {
      mockGroupRepo.findMembers.mockResolvedValue([{ userId: "u1" }]);
      const data: any = {
        groupId: "g1",
        payerId: "u1",
        shares: [{ shareAmount: 50, userId: "u2" }], // U2 not in group
      };
      expect(expenseService.create(data, "u1")).rejects.toThrow(
        '{"key":"USER_NOT_IN_GROUP","params":{"userId":"u2"}}',
      );
    });
  });

  describe("findByGroup", () => {
    test("should return paginated expenses", async () => {
      mockGroupRepo.findMembers.mockResolvedValue([{ userId: "u1" }]);
      mockExpenseRepo.findByGroup.mockResolvedValue({
        items: [{ id: "e1", description: "Lunch", payerName: "Admin" }],
        total: 1,
      });

      const res = await expenseService.findByGroup("g1", "u1", {
        page: 1,
        limit: 10,
      });
      expect(res.items).toHaveLength(1);
      expect(res.meta.total).toBe(1);
      expect(res.meta.totalPages).toBe(1);
    });
  });

  describe("softDelete", () => {
    test("should throw 404 if not found", async () => {
      mockExpenseRepo.findById.mockResolvedValue(null);
      expect(expenseService.deleteExpense("none", "u1")).rejects.toThrow("EXPENSE_NOT_FOUND");
    });
  });
});
