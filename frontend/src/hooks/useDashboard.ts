import { useQuery, useQueryClient } from "@tanstack/react-query";
import { dashboardApi } from "../api/dashboard.api";
import type { DashboardSummary, TrendPoint, CategoryBreakdownItem } from "../types";

export function useDashboardSummary(filters?: { from?: string; to?: string }) {
  return useQuery<DashboardSummary>({
    queryKey: ["dashboard", "summary", filters],
    queryFn: () => dashboardApi.summary(filters).then((r) => r),
    enabled: !!filters?.from && !!filters?.to,
  });
}

export function useTrends(period: "daily" | "monthly", from: string, to: string) {
  return useQuery<TrendPoint[]>({
    queryKey: ["dashboard", "trends", period, from, to],
    queryFn: () => dashboardApi.trends(period, from, to).then((r) => r),
  });
}

export function useCategoryBreakdown(
  type: "income" | "expense" | "transfer",
) {
  return useQuery<CategoryBreakdownItem[]>({
    queryKey: ["dashboard", "categoryBreakdown", type],
    queryFn: () =>
      dashboardApi.categoryBreakdown(type).then((r) => r),
  });
}