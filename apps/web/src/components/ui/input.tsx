"use client";

import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AlertCircle, Eye, EyeOff } from "./icon";

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  error?: string | null;
  hint?: string;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  fullWidth?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    hint,
    leadingIcon,
    trailingIcon,
    type = "text",
    className,
    id: idProp,
    placeholder,
    fullWidth = true,
    ...rest
  },
  ref
) {
  const reactId = useId();
  const id = idProp ?? reactId;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const effectiveType = isPassword && showPassword ? "text" : type;
  const hasError = Boolean(error);

  return (
    <div className={cn(fullWidth && "w-full")}>
      {label ? (
        <label
          htmlFor={id}
          className="mb-2 block text-[13px] font-medium tracking-tight text-fg-muted"
        >
          {label}
        </label>
      ) : null}

      <div
        className={cn(
          "group flex h-11 w-full items-center gap-2 rounded-[var(--radius-lg)] border bg-surface-2 px-3.5",
          "transition-[border-color,box-shadow] duration-200 ease-out",
          "focus-within:border-[var(--border-strong)] focus-within:shadow-[var(--focus-ring)]",
          hasError
            ? "border-[var(--error)]/65 focus-within:border-[var(--error)] focus-within:shadow-[0_0_0_3px_rgba(194,85,80,0.15)]"
            : "border-[var(--border-color)] hover:border-[var(--border-strong)]"
        )}
      >
        {leadingIcon ? (
          <span className="flex shrink-0 text-fg-subtle transition-colors duration-150 group-focus-within:text-fg-muted">
            {leadingIcon}
          </span>
        ) : null}

        <input
          ref={ref}
          id={id}
          type={effectiveType}
          placeholder={placeholder}
          aria-invalid={hasError}
          aria-describedby={
            hasError ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent text-sm leading-5 text-fg placeholder:text-fg-subtle outline-none",
            className
          )}
          {...rest}
        />

        {isPassword ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((s) => !s)}
            className="flex shrink-0 rounded-[var(--radius-sm)] p-1 text-fg-subtle transition-colors duration-150 hover:bg-surface-3 hover:text-fg"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        ) : null}

        {hasError && !isPassword ? (
          <span className="flex shrink-0 text-[var(--error)]">
            <AlertCircle size={16} />
          </span>
        ) : null}

        {trailingIcon && !hasError && !isPassword ? (
          <span className="flex shrink-0 text-fg-subtle">{trailingIcon}</span>
        ) : null}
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
