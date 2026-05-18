import type { CurrencyCode, SplitType } from "./common";

export interface ExpenseShareResponse {
  id: string;
  expenseId: string;
  userId: string;
  userName?: string;
  shareAmount: number;
  sharePercentage: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseResponse {
  id: string;
  groupId: string;
  payerId: string;
  payerName?: string;
  createdById: string;
  amount: number;
  currency: CurrencyCode;
  description: string;
  splitType: SplitType;
  expenseDate: string;
  createdAt: string;
  updatedAt: string;
  shares?: ExpenseShareResponse[];
}

export interface CreateExpenseRequest {
  groupId: string;
  payerId: string;
  amount: number;
  currency: CurrencyCode;
  description: string;
  splitType?: SplitType;
  expenseDate?: string;
  shares: {
    userId: string;
    shareAmount: number;
    sharePercentage?: number;
  }[];
}
