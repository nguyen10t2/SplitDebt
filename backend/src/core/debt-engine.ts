export interface UserBalance {
  userId: string;
  netAmount: number; // Positive means they are owed money, negative means they owe money
}

export interface SettlementSuggestion {
  fromUserId: string;
  toUserId: string;
  amount: number;
}

export class DebtEngine {
  /**
   * Simplifies debts using a greedy algorithm to minimize the number of transactions.
   * Ensures no mutation of the input balances array.
   */
  static simplifyDebts(balances: UserBalance[]): SettlementSuggestion[] {
    const suggestions: SettlementSuggestion[] = [];

    // 1. Separate into debtors and creditors with deep copies to avoid mutation
    const debtors = balances
      .filter((b) => b.netAmount < 0)
      .map((b) => ({ netAmount: Math.abs(b.netAmount), userId: b.userId }))
      .sort((a, b) => b.netAmount - a.netAmount);

    const creditors = balances
      .filter((b) => b.netAmount > 0)
      .map((b) => ({ netAmount: b.netAmount, userId: b.userId }))
      .sort((a, b) => b.netAmount - a.netAmount);

    let dIdx = 0;
    let cIdx = 0;

    // 2. Greedy match
    while (dIdx < debtors.length && cIdx < creditors.length) {
      const debtor = debtors[dIdx];
      const creditor = creditors[cIdx];

      const settleAmount = Math.min(debtor.netAmount, creditor.netAmount);

      if (settleAmount > 0) {
        suggestions.push({
          amount: settleAmount,
          fromUserId: debtor.userId,
          toUserId: creditor.userId,
        });
      }

      debtor.netAmount -= settleAmount;
      creditor.netAmount -= settleAmount;

      if (debtor.netAmount === 0) {
        dIdx++;
      }
      if (creditor.netAmount === 0) {
        cIdx++;
      }
    }

    return suggestions;
  }

  /**
   * Aggregates net balances from raw financial events.
   */
  static calculateNetBalances(
    userIds: string[],
    expenses: {
      payerId: string;
      amount: number;
      shares: { userId: string; amount: number }[];
    }[],
    settlements: { senderId: string; receiverId: string; amount: number }[],
  ): UserBalance[] {
    const balanceMap = new Map<string, number>();
    userIds.forEach((id) => balanceMap.set(id, 0));

    // 1. Process Expenses
    for (const exp of expenses) {
      balanceMap.set(exp.payerId, (balanceMap.get(exp.payerId) || 0) + exp.amount);

      for (const share of exp.shares) {
        balanceMap.set(share.userId, (balanceMap.get(share.userId) || 0) - share.amount);
      }
    }

    // 2. Process Settlements
    for (const set of settlements) {
      // Sender is credited (they paid back, reducing their debt)
      balanceMap.set(set.senderId, (balanceMap.get(set.senderId) || 0) + set.amount);

      // Receiver is debited (they received money, reducing their credit)
      balanceMap.set(set.receiverId, (balanceMap.get(set.receiverId) || 0) - set.amount);
    }

    return Array.from(balanceMap.entries()).map(([userId, netAmount]) => ({
      netAmount,
      userId,
    }));
  }
}
