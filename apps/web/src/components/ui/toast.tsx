"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import { cn } from "@/lib/cn";
import { AlertCircle, AlertTriangle, CheckCircle, X } from "./icon";

type ToastTone = "success" | "error" | "info" | "warning";

interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
}

interface ToastItem extends ToastInput {
  id: string;
}

interface ToastContext {
  show: (toast: ToastInput) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
}

const Ctx = createContext<ToastContext | null>(null);

export function useToast(): ToastContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}

const toneStyles: Record<ToastTone, { border: string; icon: ReactNode; iconColor: string }> = {
  success: {
    border: "border-l-[var(--success)]",
    icon: <CheckCircle size={17} strokeWidth={1.75} />,
    iconColor: "text-[var(--success)]"
  },
  error: {
    border: "border-l-[var(--error)]",
    icon: <AlertCircle size={17} strokeWidth={1.75} />,
    iconColor: "text-[var(--error)]"
  },
  warning: {
    border: "border-l-[var(--warning)]",
    icon: <AlertTriangle size={17} strokeWidth={1.75} />,
    iconColor: "text-[var(--warning)]"
  },
  info: {
    border: "border-l-[var(--brand-primary)]",
    icon: <AlertCircle size={17} strokeWidth={1.75} />,
    iconColor: "text-[var(--brand-primary)]"
  }
};

const MAX_VISIBLE_TOASTS = 5;
let toastIdCounter = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current.values()) {
        clearTimeout(timer);
      }
      timersRef.current.clear();
    };
  }, []);

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setItems((cur) => cur.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (toast: ToastInput) => {
      const id = String(++toastIdCounter);
      setItems((cur) => {
        const item: ToastItem = {
          id,
          tone: toast.tone ?? "info",
          title: toast.title,
          description: toast.description
        };
        const next = [...cur, item];
        return next.length > MAX_VISIBLE_TOASTS ? next.slice(next.length - MAX_VISIBLE_TOASTS) : next;
      });
      const timer = setTimeout(() => dismiss(id), 4000);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  const value = useMemo<ToastContext>(
    () => ({
      show,
      success: (title, description) => show({ title, description, tone: "success" }),
      error: (title, description) => show({ title, description, tone: "error" }),
      info: (title, description) => show({ title, description, tone: "info" })
    }),
    [show]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2"
      >
        {items.map((t) => {
          const tone = t.tone ?? "info";
          const s = toneStyles[tone];
          return (
            <div
              key={t.id}
              className={cn(
                "pointer-events-auto relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-color)] border-l-[3px] bg-surface-2 px-4 py-3 shadow-[var(--shadow-md)] animate-slide-in-right",
                s.border,
                tone === "info" ? "shadow-[var(--shadow-sm)]" : ""
              )}
            >
              <div className="flex items-start gap-3">
                <span className={cn("mt-0.5 shrink-0 opacity-95", s.iconColor)}>{s.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium tracking-tight text-fg">{t.title}</div>
                  {t.description ? (
                    <div className="mt-0.5 text-xs leading-snug text-fg-muted">{t.description}</div>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="-m-1 shrink-0 rounded-[var(--radius-md)] p-1.5 text-fg-subtle transition-colors duration-150 hover:bg-surface-3 hover:text-fg"
                  aria-label="Dismiss"
                >
                  <X size={14} strokeWidth={1.75} />
                </button>
              </div>
              <div
                className={cn(
                  "toast-progress absolute inset-x-0 bottom-0 h-px opacity-70",
                  tone === "success" && "bg-[var(--success)]",
                  tone === "error" && "bg-[var(--error)]",
                  tone === "warning" && "bg-[var(--warning)]",
                  tone === "info" && "bg-[var(--brand-primary)]"
                )}
              />
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}
