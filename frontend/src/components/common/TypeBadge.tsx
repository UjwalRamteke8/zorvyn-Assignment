import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";

import { cn } from "../../lib/utils";
import type { RecordType } from "@/types";

const TYPE_CONFIG: Record<
  RecordType,
  {
    label: string;
    classes: string;
    icon: typeof ArrowDownLeft;
  }
> = {
  income: {
    label: "Income",
    classes:
      "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300",
    icon: ArrowDownLeft,
  },
  expense: {
    label: "Expense",
    classes:
      "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300",
    icon: ArrowUpRight,
  },
  transfer: {
    label: "Transfer",
    classes:
      "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300",
    icon: ArrowLeftRight,
  },
};

export interface TypeBadgeProps {
  type: RecordType;
  showIcon?: boolean;
  className?: string;
}

export function TypeBadge({
  type,
  showIcon = true,
  className,
}: TypeBadgeProps) {
  const config = TYPE_CONFIG[type];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        config.classes,
        className,
      )}
    >
      {showIcon ? <Icon className="h-3 w-3" aria-hidden="true" /> : null}
      {config.label}
    </span>
  );
}
