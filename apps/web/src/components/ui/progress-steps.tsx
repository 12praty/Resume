"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Check, Loader } from "./icon";

export interface ProgressStep {
  key: string;
  label: string;
}

interface ProgressStepsProps {
  steps: ProgressStep[];
  active: boolean;
  done?: boolean;
  durationMs?: number;
}

export function ProgressSteps({
  steps,
  active,
  done = false,
  durationMs = 9000
}: ProgressStepsProps) {
  const [tickProgress, setTickProgress] = useState(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active || done) {
      startRef.current = null;
      return;
    }
    startRef.current = Date.now();
    const id = window.setInterval(() => {
      const start = startRef.current;
      if (start == null) return;
      const elapsed = Date.now() - start;
      setTickProgress(Math.min(95, (elapsed / durationMs) * 100));
    }, 120);
    return () => {
      window.clearInterval(id);
    };
  }, [active, done, durationMs]);

  const progress = !active ? 0 : done ? 100 : tickProgress;
  const stepCount = steps.length;
  const stepProgress = (progress / 100) * stepCount;
  const currentIdx = Math.min(stepCount - 1, Math.floor(stepProgress));
  const eta =
    active && !done
      ? Math.max(1, Math.ceil((durationMs * (100 - progress)) / 100 / 1000))
      : 0;

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-2 p-6 shadow-[var(--shadow-xs)]">
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm font-medium tracking-tight text-fg">
          {done ? "Done" : "Tailoring your resume…"}
        </div>
        <div className="text-xs tabular-nums text-fg-muted">
          {done ? "100%" : `${Math.round(progress)}%`}
          {!done && active ? (
            <span className="ml-2 text-fg-subtle">~{eta}s</span>
          ) : null}
        </div>
      </div>

      <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-surface-3">
        <div
          className="h-full rounded-full bg-[var(--brand-primary)]/85 transition-[width] duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <ol className="mt-6 space-y-2.5">
        {steps.map((step, i) => {
          const isDone = done || i < currentIdx;
          const isActive = !done && i === currentIdx;
          return (
            <li
              key={step.key}
              className={cn(
                "flex items-center gap-3 text-sm transition-colors duration-150",
                isDone ? "text-fg" : isActive ? "text-fg" : "text-fg-subtle"
              )}
            >
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border text-[11px] transition-colors duration-150",
                  isDone &&
                    "border-[rgba(63,143,106,0.35)] bg-[rgba(63,143,106,0.08)] text-[var(--success)]",
                  isActive &&
                    "border-[var(--brand-primary)]/40 bg-[var(--brand-soft)] text-[var(--brand-primary)] shadow-[var(--shadow-xs)]",
                  !isDone &&
                    !isActive &&
                    "border-[var(--border-color)] bg-surface-3 text-fg-subtle"
                )}
              >
                {isDone ? (
                  <Check size={12} strokeWidth={2} />
                ) : isActive ? (
                  <Loader size={12} strokeWidth={1.75} className="animate-spin-slow" />
                ) : (
                  <span className="tabular-nums">{i + 1}</span>
                )}
              </span>
              <span className={cn(isActive && "font-medium")}>{step.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
