import { type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ArrowDown, ArrowUp } from "./icon";

/** Kept for call-site compatibility — visuals are intentionally unified */
type Accent = "indigo" | "emerald" | "amber" | "blue";

interface StatsCardProps {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  accent?: Accent;
  trend?: { value: string; direction: "up" | "down" | "flat" };
  hint?: string;
}

export function StatsCard({
  label,
  value,
  icon,
  trend,
  hint
}: StatsCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-2 p-6 shadow-[var(--shadow-xs)]",
        "transition-[border-color,box-shadow,transform] duration-200 ease-out",
        "hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-sm)]"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-color)] bg-surface-3/80 text-fg-muted"
          )}
        >
          <span className="opacity-90">{icon}</span>
        </div>
        {trend ? (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tracking-tight",
              trend.direction === "up" && "bg-[rgba(63,143,106,0.08)] text-[var(--success)]",
              trend.direction === "down" && "bg-[rgba(194,85,80,0.07)] text-[var(--error)]",
              trend.direction === "flat" &&
                "bg-[var(--surface-3)] text-fg-muted"
            )}
          >
            {trend.direction === "up" && <ArrowUp size={12} strokeWidth={1.75} />}
            {trend.direction === "down" && <ArrowDown size={12} strokeWidth={1.75} />}
            {trend.value}
          </span>
        ) : null}
      </div>

      <div className="mt-5">
        <div className="font-display text-[1.625rem] font-semibold tracking-tight text-fg tabular-nums leading-none">
          {value}
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-[13px] leading-snug text-fg-muted">{label}</span>
          {hint ? (
            <span className="text-[11px] text-fg-subtle">· {hint}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
