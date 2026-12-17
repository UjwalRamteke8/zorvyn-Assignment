import { create } from "@tanstack/react-query";
import type { FinancialRecord, User, TrendPoint, CategoryBreakdownItem } from "../types";
import type { RecordFilters } from "../types";

export const queryKeys = {
  auth: {
    me: ["me"],
    login: ["login"],
    logout: ["logout"],
  },

  records: {
    all: ["records"] as const,
    list: (filters?: RecordFilters) => [...queryKeys.records.all, "list", filters] as const,
    detail: (id: string) => ["records", "detail", id] as const,
  },

  dashboard: {
    all: ["dashboard"] as const,
    summary: (filters?: { from?: string; to?: string }) =>
      [...queryKeys.dashboard.all, "summary", filters] as const,
    trends: (period: "daily" | "monthly", from: string, to: string) =>
      [...queryKeys.dashboard.all, "trends", period, from, to] as const,
    categoryBreakdown: (type: "income" | "expense" | "transfer") =>
      [...queryKeys.dashboard.all, "categoryBreakdown", type] as const,
  },

  users: {
    all: ["users"] as const,
    list: [...queryKeys.users.all] as const,
    detail: (id: string) => [...queryKeys.users.all, "detail", id] as const,
  },
} as const;

export type QueryKey = typeof queryKeys[keyof typeof queryKeys];

export const useQuery = create(queryKeys);