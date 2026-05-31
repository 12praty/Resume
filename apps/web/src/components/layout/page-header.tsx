import { type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PageHeaderProps {
  /** Small label above the title — “where you are” in the product voice */
  kicker?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  kicker,
  title,
  description,
  actions,
  className
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-4 border-b border-[var(--border-color)] pb-8 md:flex-row md:items-end md:justify-between md:gap-6",
        className
      )}
    >
      <div className="min-w-0 space-y-2">
        {kicker ? (
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">
            {kicker}
          </p>
        ) : null}
        <h1 className="font-display text-[1.65rem] font-semibold leading-[1.18] tracking-[-0.028em] text-fg text-balance md:text-[1.85rem]">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-fg-muted md:text-[15px]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2 pt-1 md:pt-0">{actions}</div>
      ) : null}
    </div>
  );
}
