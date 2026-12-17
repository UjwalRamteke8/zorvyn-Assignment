import { AlertTriangle, RefreshCw } from "lucide-react";

import { Button } from "../ui/button";
import { cn } from "../../lib/utils";

export interface ErrorStateProps {
  title?: string;
  message: string;
  statusCode?: number;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = "Unable to load data",
  message,
  statusCode,
  onRetry,
  retryLabel = "Try again",
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex h-full flex-col items-center justify-center rounded-xl border border-rose-200/90 bg-rose-50/60 px-6 py-10 text-center shadow-sm dark:border-rose-900/60 dark:bg-rose-950/25",
        className,
      )}
    >
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 ring-4 ring-rose-500/10 dark:bg-rose-900/60 dark:text-rose-300 dark:ring-rose-500/15">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <h3 className="text-base font-semibold tracking-tight text-foreground">
          {title}
        </h3>
        {typeof statusCode === "number" ? (
          <span className="rounded-md bg-rose-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-rose-800 ring-1 ring-inset ring-rose-200 dark:bg-rose-900/70 dark:text-rose-200 dark:ring-rose-800/60">
            HTTP {statusCode}
          </span>
        ) : null}
      </div>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {message}
      </p>
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-5 bg-background/80"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
