"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "@/components/ui/icon";
import { useMounted } from "@/lib/hooks";

export function ThemeToggle() {
  const { theme, setTheme, systemTheme } = useTheme();
  const mounted = useMounted();

  const current = theme === "system" ? systemTheme : theme;
  const next = current === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={mounted ? `Switch to ${next} mode` : "Toggle theme"}
      title={mounted ? `Switch to ${next} mode` : "Loading…"}
      disabled={!mounted}
      className="inline-flex size-11 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-3/80 text-fg-muted transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-surface-3 hover:text-fg active:scale-[0.98] disabled:opacity-50 dark:bg-surface-3/55"
    >
      {mounted ? (
        current === "dark" ? (
          <Sun size={16} strokeWidth={1.75} />
        ) : (
          <Moon size={16} strokeWidth={1.75} />
        )
      ) : (
        <span className="size-4 rounded-full bg-fg-subtle/20" />
      )}
    </button>
  );
}
