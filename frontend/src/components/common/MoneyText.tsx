import { cn, formatCurrency } from "../../lib/utils";

export type MoneyTone = "auto" | "income" | "expense" | "neutral";

export interface MoneyTextProps {
  amount: number;
  currency?: string;
  locale?: string;
  showSign?: boolean;
  tone?: MoneyTone;
  className?: string;
}

export function MoneyText({
  amount,
  currency = "USD",
  locale = "en-US",
  showSign = false,
  tone = "auto",
  className,
}: MoneyTextProps) {
  const isPositive = amount > 0;
  const isNegative = amount < 0;

  const resolvedTone: Exclude<MoneyTone, "auto"> =
    tone === "auto"
      ? isPositive
        ? "income"
        : isNegative
          ? "expense"
          : "neutral"
      : tone;

  const formatted = formatCurrency(Math.abs(amount), currency, locale);
  const prefix = isNegative ? "-" : showSign && isPositive ? "+" : "";

  return (
    <span
      className={cn(
        "font-semibold tabular-nums",
        resolvedTone === "income" && "text-emerald-700 dark:text-emerald-400",
        resolvedTone === "expense" && "text-rose-700 dark:text-rose-400",
        resolvedTone === "neutral" && "text-foreground",
        className,
      )}
    >
      {prefix}
      {formatted}
    </span>
  );
}
