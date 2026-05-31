"use client";

import { forwardRef, useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | null;
  hint?: string;
  showCounter?: boolean;
  maxCounter?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    label,
    error,
    hint,
    showCounter,
    maxCounter,
    className,
    id: idProp,
    value,
    rows = 6,
    ...rest
  },
  ref
) {
  const reactId = useId();
  const id = idProp ?? reactId;
  const hasError = Boolean(error);
  const length = typeof value === "string" ? value.length : 0;

  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between gap-3">
        {label ? (
          <label htmlFor={id} className="text-[13px] font-medium tracking-tight text-fg-muted">
            {label}
          </label>
        ) : (
          <span />
        )}
        {showCounter ? (
          <span className="text-[11px] text-fg-subtle tabular-nums">
            {length}
            {maxCounter ? ` / ${maxCounter}` : ""}
          </span>
        ) : null}
      </div>

      <div
        className={cn(
          "group rounded-[var(--radius-lg)] border bg-[var(--control-inset-bg)] transition-[border-color,box-shadow] duration-200 ease-out",
          "focus-within:border-[var(--border-strong)] focus-within:shadow-[var(--focus-ring)]",
          hasError
            ? "border-[var(--error)]/65 focus-within:border-[var(--error)] focus-within:shadow-[0_0_0_3px_rgba(194,85,80,0.15)]"
            : "border-[var(--border-color)] hover:border-[var(--border-strong)]"
        )}
      >
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          value={value}
          aria-invalid={hasError}
          aria-describedby={
            hasError ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          className={cn(
            "block w-full resize-none rounded-[var(--radius-lg)] bg-transparent px-3.5 py-3.5 text-sm leading-6 text-fg placeholder:text-fg-subtle outline-none",
            className
          )}
          {...rest}
        />
      </div>

      {hasError ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-[var(--error)]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-fg-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
