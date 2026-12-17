import { api } from "./client";
import type { DashboardSummary, TrendPoint, CategoryBreakdownItem } from "../types";

export interface DashboardSummaryResponse {
  success: true;
  data: {
    overview: {
      totalIncome: number;
      totalExpenses: number;
      netBalance: number;
    };
    categoryWiseTotals: { type: string; category: string; amount: number }[];
    monthlyTrends: { year: number; month: number; type: string; amount: number }[];
    recentActivity: FinancialRecord[];
  };
}

export const dashboardApi = {
  async summary(filters?: { from?: string; to?: string }): Promise<DashboardSummary> {
    const params = new URLSearchParams();
    if (filters?.from) params.append("from", filters.from);
    if (filters?.to) params.append("to", filters.to);

    const response = await api.get<DashboardSummaryResponse>(`/dashboard/summary?${params}`);
    return response.data.data.overview;
  },

  async trends(period: "daily" | "monthly", from: string, to: string): Promise<TrendPoint[]> {
    const params = new URLSearchParams({ period, from, to });
    const response = await api.get<{ success: true; data: TrendPoint[] }>(`/dashboard/trends?${params}`);
    return response.data.data;
  },

  async categoryBreakdown(type: "income" | "expense" | "transfer"): Promise<CategoryBreakdownItem[]> {
    const params = new URLSearchParams({ type });
    const response = await api.get<{ success: true; data: CategoryBreakdownItem[] }>(`/dashboard/category-breakdown?${params}`);
    return response.data.data;
  },
};