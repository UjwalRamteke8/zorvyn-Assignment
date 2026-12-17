export type UserRole = "admin" | "analyst" | "viewer";

export type RecordType = "income" | "expense" | "transfer";

export interface User {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FinancialRecord {
  id: string;
  description: string;
  amount: number;
  type: RecordType;
  category: string;
  date: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  statusCode: number;
  timestamp: string;
}

export interface DashboardSummary {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  categoryBreakdown: Record<string, number>;
  recordCount: number;
}

export interface PaginatedRecord {
  data: FinancialRecord[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RecordFilters {
  type?: RecordType;
  category?: string;
  from?: string;
  to?: string;
}

export interface TrendPoint {
  year: number;
  month: number;
  type: RecordType;
  amount: number;
}

export interface CategoryBreakdownItem {
  type: RecordType;
  category: string;
  amount: number;
}