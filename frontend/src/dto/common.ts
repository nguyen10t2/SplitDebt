export type CurrencyCode = "USD" | "VND";
export type GroupRole = "OWNER" | "ADMIN" | "MEMBER";
export type SplitType = "EQUAL" | "EXACT" | "PERCENTAGE";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  details?: unknown;
}

export interface Paginated<T> {
  items: T[];
  meta: {
    limit: number;
    page: number;
    total: number;
    totalPages: number;
  };
}
