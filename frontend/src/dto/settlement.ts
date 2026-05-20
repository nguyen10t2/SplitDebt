import type { CurrencyCode } from "./common";

export interface SettlementResponse {
  id: string;
  groupId: string;
  senderId: string;
  senderName?: string;
  receiverId: string;
  receiverName?: string;
  amount: number;
  currency: CurrencyCode;
  settledAt: string;
  createdAt: string;
}

export interface CreateSettlementRequest {
  groupId: string;
  senderId: string;
  receiverId: string;
  amount: number;
  currency: CurrencyCode;
  settledAt?: string;
}
