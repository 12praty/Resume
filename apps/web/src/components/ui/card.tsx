import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  accent?: "indigo" | "emerald" | "amber" | "blue" | "rose";
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, interactive, accent, children, ...rest },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn(
        "relative rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-2 p-5 md:p-6 shadow-none",
        "transition-[border-color,box-shadow,transform] duration-200 ease-out",
        interactive &&
          "hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-sm)] hover:-translate-y-px cursor-default",
        accent &&
          "before:pointer-events-none before:absolute before:left-5 before:right-5 before:top-0 before:h-px before:rounded-none before:bg-[var(--brand-primary)]/35 md:before:left-6 md:before:right-6",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
});

export function CardHeader({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)} {...rest}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("text-[15px] font-semibold tracking-tight text-fg", className)} {...rest}>
      {children}
    </div>
  );
}

export function CardDescription({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("mt-1 text-sm leading-relaxed text-fg-muted", className)} {...rest}>
      {children}
    </div>
  );
}

export function CardContent({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("mt-6", className)} {...rest}>
      {children}
    </div>
  );
}
