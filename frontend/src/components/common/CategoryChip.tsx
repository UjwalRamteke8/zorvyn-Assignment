import { Tag, X } from "lucide-react";

import { cn } from "../../lib/utils";

export interface CategoryChipProps {
  category: string;
  selected?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  className?: string;
}

export function CategoryChip({
  category,
  selected = false,
  onClick,
  onRemove,
  className,
}: CategoryChipProps) {
  const baseClass = cn(
    "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
    selected
      ? "border-primary bg-primary/10 text-primary dark:bg-primary/20 dark:text-indigo-300"
      : "border-border bg-secondary/70 text-secondary-foreground",
    onClick && "cursor-pointer hover:bg-accent hover:text-accent-foreground",
    className,
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        <Tag className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
        <span>{category}</span>
      </button>
    );
  }

  return (
    <span className={baseClass}>
      <Tag className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
      <span>{category}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${category}`}
          className="ml-0.5 rounded-sm p-0.5 text-muted-foreground hover:bg-background/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-3 w-3" />
        </button>
      ) : null}
    </span>
  );
}
