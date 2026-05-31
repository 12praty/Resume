import Link from "next/link";
import { type ReactNode } from "react";
import { Sparkles } from "./icon";

interface AuthShellProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-mesh">
      <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-[rgba(82,102,174,0.04)] to-transparent dark:from-[rgba(124,142,201,0.05)] pointer-events-none" />

      <div className="mx-auto flex min-h-dvh max-w-[26rem] flex-col items-center justify-center px-4 py-12">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2.5 text-fg transition-opacity duration-200 hover:opacity-85"
        >
          <span className="flex size-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand-primary)] text-white shadow-[var(--shadow-xs)] ring-1 ring-black/5">
            <Sparkles size={17} strokeWidth={1.75} />
          </span>
          <span className="font-display text-[15px] font-semibold tracking-tight">
            Resume Builder
          </span>
        </Link>

        <div className="w-full rounded-[var(--radius-xl)] border border-[var(--border-color)] bg-surface-2 p-8 shadow-[var(--shadow-md)] animate-fade-up ring-1 ring-black/[0.02] dark:ring-white/[0.04]">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">{subtitle}</p>
          ) : null}

          <div className="mt-8">{children}</div>
        </div>

        {footer ? (
          <div className="mt-8 max-w-sm text-center text-[12px] leading-relaxed text-fg-subtle">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
