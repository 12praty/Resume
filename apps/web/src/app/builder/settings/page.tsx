"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { LogOut, Moon, Sun } from "@/components/ui/icon";
import { useMounted } from "@/lib/hooks";
import { apiFetch, type AuthUser } from "@/lib/api";

export default function SettingsPage() {
  const router = useRouter();
  const toast = useToast();
  const { theme, setTheme, systemTheme } = useTheme();
  const mounted = useMounted();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const current = theme === "system" ? systemTheme : theme;

  useEffect(() => {
    const abort = new AbortController();
    apiFetch("/v1/auth/me", { signal: abort.signal })
      .then(async (res) => {
        if (!res.ok) return null;
        return ((await res.json()) as { user: AuthUser }).user;
      })
      .then((nextUser) => {
        setUser(nextUser);
      })
      .catch(() => undefined);
    return () => {
      abort.abort();
    };
  }, []);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await apiFetch("/v1/auth/signout", { method: "POST" });
      toast.info("Signed out");
      router.push("/");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        kicker="Session & chrome"
        title="Tune how Résumé Desk feels on your device"
        description="Theme and sign-out manage this browser only — your saved resumes live with your account snapshot below."
      />

      <div className="grid gap-6 stagger">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Read-only for now.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" value={mounted ? user?.email ?? "—" : "—"} />
            <Field label="Plan" value="Free" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Default is dark. Your preference is saved on this device.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              {(["light", "dark", "system"] as const).map((opt) => {
                const active =
                  (theme ?? "system") === opt ||
                  (opt === "system" && theme === "system");
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setTheme(opt)}
                    className={cn(
                      "group flex flex-col items-start gap-3 rounded-[var(--radius-lg)] border p-4 text-left transition-[border-color,box-shadow] duration-200 ease-out",
                      active
                        ? "border-[var(--border-strong)] bg-[var(--brand-soft)] shadow-[var(--shadow-xs)]"
                        : "border-[var(--border-color)] bg-surface-2 hover:border-[var(--border-strong)]"
                    )}
                  >
                    <span className="flex size-8 items-center justify-center rounded-[var(--radius-md)] bg-surface-3 text-fg-muted">
                      {opt === "light" ? (
                        <Sun size={14} />
                      ) : opt === "dark" ? (
                        <Moon size={14} />
                      ) : (
                        <span className="text-xs font-semibold">A</span>
                      )}
                    </span>
                    <div>
                      <div className="text-sm font-medium capitalize text-fg">
                        {opt}
                      </div>
                      <div className="text-[11px] text-fg-subtle">
                        {opt === "system"
                          ? `Follows OS · ${current ?? "—"}`
                          : opt}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Session</CardTitle>
              <CardDescription>
                Sign out of this device. Saved resumes stay safe.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Button
              variant="danger"
              leadingIcon={<LogOut size={14} />}
              onClick={() => setSignOutOpen(true)}
            >
              Sign out
            </Button>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        title="Sign out?"
        description="You'll be returned to the homepage."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSignOutOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSignOut}
              loading={signingOut}
            >
              Sign out
            </Button>
          </>
        }
      />
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-[0.06em] text-fg-subtle">
        {label}
      </div>
      <div className="mt-2 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-3/40 px-3.5 py-2.5 text-sm text-fg">
        {value}
      </div>
    </div>
  );
}
