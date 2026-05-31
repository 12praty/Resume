"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMounted } from "@/lib/hooks";
import { ChevronDown, LogOut, Menu, Settings } from "@/components/ui/icon";
import { ThemeToggle } from "@/components/theme-toggle";
import { getWorkspaceHeader } from "@/lib/workspace-routes";

interface TopBarProps {
  email?: string | null;
  onMenuClick?: () => void;
  onSignOut?: () => void;
}

export function TopBar({ email, onMenuClick, onSignOut }: TopBarProps) {
  const pathname = usePathname() ?? "/builder";
  const { kicker, title } = getWorkspaceHeader(pathname);

  const menuRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const mounted = useMounted();

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const initial = (email && mounted ? email[0] : "?").toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex min-h-[3.75rem] items-center gap-3 border-b border-[var(--border-color)] bg-surface-1/92 px-4 py-2 backdrop-blur-md md:px-8 md:py-0">
      <button
        type="button"
        onClick={onMenuClick}
        className="-m-1 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-fg-muted transition-colors duration-150 hover:bg-surface-3 hover:text-fg md:hidden"
        aria-label="Open menu"
      >
        <Menu size={20} strokeWidth={1.75} />
      </button>

      <div className="min-w-0 flex-1 md:min-w-[12rem] md:flex-initial">
        <div className="hidden md:block pl-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">
            {kicker}
          </p>
          <p className="mt-0.5 font-display text-lg font-semibold leading-tight tracking-[-0.02em] text-fg">
            {title}
          </p>
        </div>

        <p
          className="truncate px-1 text-center font-display text-[15px] font-semibold leading-tight tracking-[-0.02em] text-fg md:hidden"
          title={`${title} · ${kicker}`}
        >
          {title}
        </p>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <ThemeToggle />

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((s) => !s)}
            aria-expanded={menuOpen}
            className="inline-flex h-11 min-h-11 items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-3/80 py-1.5 pl-1.5 pr-2 transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-surface-3 dark:bg-surface-3/55"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[11px] font-semibold text-white">
              {initial}
            </span>
            <ChevronDown size={14} strokeWidth={1.75} className="text-fg-subtle" />
          </button>

          {menuOpen ? (
            <div className="absolute right-0 mt-2 w-56 origin-top-right overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-2 p-1 shadow-[var(--shadow-md)] animate-scale-in dark:bg-surface-2">
              <div className="rounded-[var(--radius-md)] px-3 py-2.5">
                <div className="text-[11px] uppercase tracking-[0.05em] text-fg-subtle">
                  Signed in as
                </div>
                <div className="mt-1 truncate text-sm font-medium text-fg">
                  {mounted && email ? email : "—"}
                </div>
              </div>
              <div className="my-1 h-px bg-[var(--border-color)]" />
              <div className="space-y-0.5 pb-1">
                <Link
                  href="/builder/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-sm text-fg-muted transition-colors duration-150 hover:bg-surface-3 hover:text-fg"
                >
                  <Settings size={14} strokeWidth={1.75} /> Settings
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut?.();
                  }}
                  className="flex w-full items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-left text-sm text-fg-muted transition-colors duration-150 hover:bg-[rgba(194,85,80,0.06)] hover:text-[var(--error)]"
                >
                  <LogOut size={14} strokeWidth={1.75} /> Sign out
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

