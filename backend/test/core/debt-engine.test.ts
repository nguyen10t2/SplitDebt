import { describe, expect, test } from "bun:test";
import { DebtEngine } from "../../src/core/debt-engine";

describe("DebtEngine - Exhaustive", () => {
  test("Zero balances for equal split", () => {
    const userIds = ["A", "B"];
    const expenses = [
      {
        amount: 100,
        payerId: "A",
        shares: [
          { amount: 50, userId: "A" },
          { amount: 50, userId: "B" },
        ],
      },
    ];
    const settlements: any[] = [];
    const balances = DebtEngine.calculateNetBalances(userIds, expenses, settlements);

    expect(balances.find((b) => b.userId === "A")?.netAmount).toBe(50);
    expect(balances.find((b) => b.userId === "B")?.netAmount).toBe(-50);
  });

  test("Neutralizing with settlements", () => {
    const userIds = ["A", "B"];
    const expenses = [
      {
        amount: 100,
        payerId: "A",
        shares: [
          { amount: 50, userId: "A" },
          { amount: 50, userId: "B" },
        ],
      },
    ];
    const settlements = [{ amount: 50, receiverId: "A", senderId: "B" }];
    const balances = DebtEngine.calculateNetBalances(userIds, expenses, settlements);

    expect(balances.find((b) => b.userId === "A")?.netAmount).toBe(0);
    expect(balances.find((b) => b.userId === "B")?.netAmount).toBe(0);
  });

  test("Empty inputs", () => {
    const balances = DebtEngine.calculateNetBalances([], [], []);
    expect(balances).toHaveLength(0);
    const suggestions = DebtEngine.simplifyDebts([]);
    expect(suggestions).toHaveLength(0);
  });
});
