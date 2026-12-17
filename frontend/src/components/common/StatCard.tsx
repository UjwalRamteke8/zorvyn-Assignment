import type { ReactNode } from "react";
import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";

import { Card, CardContent } from "../ui/card";
import { Skeleton } from "../ui/skeleton";
import { cn } from "../../lib/utils";

export type StatCardTone = "default" | "income" | "expense" | "warning";

const TONE_ICON_STYLES: Record<StatCardTone, string> = {
  default:
    "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/70 dark:bg-indigo-950/70 dark:text-indigo-300 dark:ring-indigo-800/60",
  income:
    "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-800/60",
  expense:
    "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/70 dark:bg-rose-950/70 dark:text-rose-300 dark:ring-rose-800/60",
  warning:
    "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/70 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800/60",
};

export interface StatCardProps {
  label: string;
  value: ReactNode;
  subtitle?: string;
  delta?: string;
  deltaPositive?: boolean;
  icon?: LucideIcon;
  tone?: StatCardTone;
  loading?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  subtitle,
  delta,
  deltaPositive,
  icon: Icon,
  tone = "default",
  loading = false,
  className,
}: StatCardProps) {
  if (loading) {
    return (
      <Card className={cn("rounded-xl border-border/80 shadow-sm", className)}>
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-36" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-10 w-10 rounded-xl" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "rounded-xl border-border/80 shadow-sm transition-all duration-200 hover:border-primary/25 hover:shadow-md",
        className,
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <div className="truncate text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {value}
            </div>
            {(subtitle || delta) && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                {delta ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium tabular-nums",
                      deltaPositive === true &&
                        "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/50",
                      deltaPositive === false &&
                        "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/70 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/50",
                      deltaPositive === undefined &&
                        "bg-muted text-muted-foreground",
                    )}
                  >
                    {deltaPositive === true ? (
                      <TrendingUp className="h-3 w-3" aria-hidden="true" />
                    ) : deltaPositive === false ? (
                      <TrendingDown className="h-3 w-3" aria-hidden="true" />
                    ) : null}
                    {delta}
                  </span>
                ) : null}
                {subtitle ? (
                  <span className="text-muted-foreground">{subtitle}</span>
                ) : null}
              </div>
            )}
          </div>
          {Icon ? (
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                TONE_ICON_STYLES[tone],
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
