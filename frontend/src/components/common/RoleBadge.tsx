import { Eye, LineChart, ShieldCheck } from "lucide-react";

import { cn } from "../../lib/utils";
import type { UserRole } from "@/types";

const ROLE_CONFIG: Record<
  UserRole,
  {
    label: string;
    classes: string;
    icon: typeof ShieldCheck;
  }
> = {
  admin: {
    label: "Admin",
    classes:
      "border-purple-200 bg-purple-50 text-purple-800 dark:border-purple-800/60 dark:bg-purple-950/60 dark:text-purple-300",
    icon: ShieldCheck,
  },
  analyst: {
    label: "Analyst",
    classes:
      "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800/60 dark:bg-blue-950/60 dark:text-blue-300",
    icon: LineChart,
  },
  viewer: {
    label: "Viewer",
    classes:
      "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
    icon: Eye,
  },
};

export interface RoleBadgeProps {
  role: UserRole;
  showIcon?: boolean;
  className?: string;
}

export function RoleBadge({
  role,
  showIcon = true,
  className,
}: RoleBadgeProps) {
  const config = ROLE_CONFIG[role];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        config.classes,
        className,
      )}
    >
      {showIcon ? <Icon className="h-3 w-3" aria-hidden="true" /> : null}
      {config.label}
    </span>
  );
}
