import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Loader } from "./icon";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "outline";
export type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--brand-primary)] text-white shadow-[var(--shadow-xs)] hover:bg-[var(--brand-hover)] hover:shadow-[var(--shadow-sm)] active:scale-[0.99]",
  secondary:
    "bg-surface-2 text-fg border border-[var(--border-color)] hover:bg-surface-3 hover:border-[var(--border-strong)] active:scale-[0.99]",
  outline:
    "bg-transparent text-fg border border-[var(--border-color)] hover:bg-surface-3 hover:border-[var(--border-strong)] active:scale-[0.99]",
  ghost:
    "bg-transparent text-fg-muted hover:text-fg hover:bg-surface-3 active:scale-[0.99]",
  danger:
    "bg-transparent text-fg-muted border border-[var(--border-color)] hover:bg-[rgba(194,85,80,0.08)] hover:text-[var(--error)] hover:border-[rgba(194,85,80,0.22)] active:scale-[0.99]"
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs gap-1.5 rounded-[var(--radius-md)]",
  md: "h-11 px-4 text-sm gap-2 rounded-[var(--radius-lg)]",
  lg: "h-12 px-5 text-sm gap-2 rounded-[var(--radius-lg)]"
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}) {
  return cn(
    "relative inline-flex select-none items-center justify-center font-medium tracking-tight",
    "transition-[transform,background,box-shadow,color,border-color,opacity] duration-200 ease-out",
    "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
    "focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)]",
    variantClasses[variant],
    sizeClasses[size],
    fullWidth && "w-full",
    className
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = "primary",
    size = "md",
    loading = false,
    leadingIcon,
    trailingIcon,
    fullWidth,
    disabled,
    children,
    type = "button",
    ...rest
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...rest}
    >
      {loading ? (
        <>
          <Loader size={16} className="animate-spin-slow" />
          <span>{typeof children === "string" ? children : "Working…"}</span>
        </>
      ) : (
        <>
          {leadingIcon ? <span className="flex shrink-0">{leadingIcon}</span> : null}
          {children ? <span>{children}</span> : null}
          {trailingIcon ? <span className="flex shrink-0">{trailingIcon}</span> : null}
        </>
      )}
    </button>
  );
});
