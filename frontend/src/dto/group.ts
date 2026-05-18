import type { CurrencyCode, GroupRole } from "./common";

export interface GroupResponse {
  id: string;
  name: string;
  description: string | null;
  inviteCode: string | null;
  defaultCurrency: CurrencyCode;
  createdAt: string;
  updatedAt: string;
  userBalance?: number;
}

export interface GroupMemberResponse {
  fullName: string;
  groupId: string;
  userId: string;
  role: GroupRole;
  joinedAt: string;
}

export interface UserBalance {
  userId: string;
  fullName: string;
  netAmount: number;
}

export interface SettlementSuggestion {
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  amount: number;
}

export interface GroupSummaryResponse extends GroupResponse {
  balances: UserBalance[];
  suggestions: SettlementSuggestion[];
}
