import { type HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Tone = "default" | "success" | "warning" | "error" | "info" | "brand";

const toneClasses: Record<Tone, { dot: string; bg: string; fg: string }> = {
  default: {
    dot: "bg-fg-subtle",
    bg: "bg-[var(--surface-3)]",
    fg: "text-fg-muted"
  },
  success: {
    dot: "bg-[var(--success)]",
    bg: "rgba(63, 143, 106, 0.1)",
    fg: "text-[var(--success)]"
  },
  warning: {
    dot: "bg-[var(--warning)]",
    bg: "rgba(185, 133, 58, 0.1)",
    fg: "text-[var(--warning)]"
  },
  error: {
    dot: "bg-[var(--error)]",
    bg: "rgba(194, 85, 80, 0.1)",
    fg: "text-[var(--error)]"
  },
  info: {
    dot: "bg-[var(--brand-primary)]",
    bg: "var(--brand-soft)",
    fg: "text-[var(--brand-primary)]"
  },
  brand: {
    dot: "bg-[var(--brand-primary)]",
    bg: "var(--brand-soft)",
    fg: "text-[var(--brand-primary)]"
  }
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  withDot?: boolean;
}

export function Badge({
  tone = "default",
  withDot = false,
  className,
  children,
  ...rest
}: BadgeProps) {
  const t = toneClasses[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-tight",
        t.bg,
        t.fg,
        className
      )}
      {...rest}
    >
      {withDot ? (
        <span className={cn("inline-block size-1.5 rounded-full", t.dot)} />
      ) : null}
      {children}
    </span>
  );
}
