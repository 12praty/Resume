"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { useMounted } from "@/lib/hooks";
import {
  Briefcase,
  History,
  HelpCircle,
  LogOut,
  Settings,
  Sparkles,
  X
} from "@/components/ui/icon";

interface NavItem {
  href: string;
  label: string;
  description: string;
  icon: ReactNode;
  match?: (pathname: string) => boolean;
}

const navItems: NavItem[] = [
  {
    href: "/builder",
    label: "Tailor",
    description: "Job + PDF → draft",
    icon: <Briefcase size={17} strokeWidth={1.75} />,
    match: (p) => p === "/builder"
  },
  {
    href: "/builder/history",
    label: "Versions",
    description: "Reopen saves",
    icon: <History size={17} strokeWidth={1.75} />,
    match: (p) => p.startsWith("/builder/history")
  },
  {
    href: "/builder/settings",
    label: "Settings",
    description: "Session & theme",
    icon: <Settings size={17} strokeWidth={1.75} />,
    match: (p) => p.startsWith("/builder/settings")
  }
];

interface SidebarProps {
  email?: string | null;
  open?: boolean;
  onClose?: () => void;
  onSignOut?: () => void;
}

export function Sidebar({ email, open = false, onClose, onSignOut }: SidebarProps) {
  const pathname = usePathname() ?? "/builder";

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-[rgba(15,13,18,0.35)] backdrop-blur-[4px] transition-opacity duration-200 md:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[var(--workspace-sidebar-width)] flex-col border-r border-[var(--border-color)] bg-surface-1 transition-transform duration-200 ease-out md:translate-x-0",
          open ? "translate-x-0 shadow-[var(--shadow-md)] md:shadow-none" : "-translate-x-full"
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 pt-8 pb-4 md:px-6">
          <div className="flex shrink-0 items-start justify-between gap-3">
            <Link href="/" className="group min-w-0">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand-primary)] text-white shadow-[var(--shadow-xs)] ring-1 ring-black/[0.06] dark:ring-white/10">
                  <Sparkles size={17} strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <span className="font-display block text-[15px] font-semibold leading-snug tracking-[-0.02em] text-fg underline-offset-4 group-hover:underline">
                    Résumé Desk
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-fg-muted">
                    Warm paper tone, ATS-sharp edits
                  </span>
                </div>
              </div>
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="-m-1 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-fg-subtle transition-colors duration-150 hover:bg-surface-3 hover:text-fg md:hidden"
              aria-label="Close menu"
            >
              <X size={18} strokeWidth={1.75} />
            </button>
          </div>

          <div className="h-px bg-[var(--border-color)]" />

          <nav aria-label="Workspace workflow" className="flex shrink-0 flex-col pb-6">
            <p className="mb-3 px-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">
              Workflow
            </p>
            <ul className="flex flex-col gap-1">
              {navItems.map((item, index) => {
                const active = item.match ? item.match(pathname) : pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "group/nav relative flex items-start gap-3 rounded-[var(--radius-xl)] px-3 py-2.5 transition-[background,color,box-shadow] duration-150",
                        active
                          ? "bg-surface-2 shadow-[var(--shadow-xs)] ring-1 ring-[var(--border-color)]"
                          : "hover:bg-surface-3"
                      )}
                    >
                      <span className="text-[11px] font-medium tabular-nums text-fg-subtle">
                        {(index + 1).toString().padStart(2, "0")}
                      </span>
                      <span
                        className={cn(
                          "flex shrink-0 text-fg-subtle transition-colors duration-150",
                          active ? "text-[var(--brand-primary)]" : "group-hover/nav:text-fg-muted"
                        )}
                      >
                        {item.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block text-[14px] font-medium leading-snug text-fg",
                            active ? "font-semibold" : undefined
                          )}
                        >
                          {item.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-fg-muted">
                          {item.description}
                        </span>
                      </span>
                      {active ? (
                        <span
                          className="pointer-events-none absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-[var(--brand-primary)] opacity-95"
                          aria-hidden
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-8 h-px bg-[var(--border-color)]" />
            <p className="mb-2 mt-6 px-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">
              Outside
            </p>
            <ul>
              <li>
                <a
                  href="https://www.bls.gov/ooh/"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start gap-3 rounded-[var(--radius-lg)] px-3 py-2.5 text-[13px] text-fg-muted transition-colors duration-150 hover:bg-surface-3 hover:text-fg"
                >
                  <HelpCircle
                    size={16}
                    strokeWidth={1.75}
                    className="mt-0.5 shrink-0 text-fg-subtle"
                  />
                  <span>
                    Career resources
                    <span className="mt-1 block text-[11px] text-fg-subtle">Opens BLS Occupational Outlook · new tab</span>
                  </span>
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <UserCard email={email} onSignOut={onSignOut} />
      </aside>
    </>
  );
}

function UserCard({
  email,
  onSignOut
}: {
  email?: string | null;
  onSignOut?: () => void;
}) {
  const mounted = useMounted();

  const display = email && mounted ? email : "—";
  const initial = (email && mounted ? email[0] : "?").toUpperCase();

  return (
    <div className="shrink-0 border-t border-[var(--border-color)] bg-surface-3/[0.12] px-5 py-4 dark:bg-surface-3/[0.15] md:px-6">
      <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-2/65 px-3 py-3 dark:bg-surface-2/55">
        <div
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary)] text-[13px] font-semibold text-white shadow-[var(--shadow-xs)]"
          aria-hidden
        >
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-medium leading-tight text-fg">{display}</div>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="inline-block size-1.5 shrink-0 rounded-full bg-[var(--success)]" />
            <span className="text-[11px] text-fg-subtle">Session active · Free tier</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="-m-1 inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-fg-subtle transition-colors duration-150 hover:bg-surface-3 hover:text-[var(--error)] focus-visible:outline-none focus-visible:shadow-[var(--focus-ring)] md:min-h-11 md:min-w-11"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={15} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
