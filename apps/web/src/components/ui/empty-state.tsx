import { type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, actions, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)] bg-surface-2/50 px-8 py-16 text-center shadow-[var(--shadow-xs)]",
        className
      )}
    >
      {icon ? (
        <div className="mb-5 flex size-14 items-center justify-center rounded-[var(--radius-xl)] border border-[var(--border-color)] bg-surface-3/50 text-fg-muted">
          {icon}
        </div>
      ) : null}
      <h3 className="font-display text-[1.125rem] font-semibold tracking-tight text-fg">{title}</h3>
      {description ? (
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-fg-muted">{description}</p>
      ) : null}
      {actions ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
