"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "./sidebar";
import { TopBar } from "./topbar";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch, type AuthUser } from "@/lib/api";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const fetchIdRef = useRef(0);

  useEffect(() => {
    const abort = new AbortController();
    const fetchId = ++fetchIdRef.current;

    apiFetch("/v1/auth/me", { signal: abort.signal })
      .then(async (res) => {
        if (fetchId !== fetchIdRef.current) return;
        if (res.status === 401) {
          router.replace("/sign-in");
          return;
        }
        if (!res.ok) throw new Error(`Session check failed: ${res.status}`);
        const json = (await res.json()) as { user: AuthUser };
        setUser(json.user);
        setSessionError(null);
      })
      .catch((e) => {
        if (fetchId !== fetchIdRef.current) return;
        if (e.name === "AbortError") {
          setSessionError("The server is not responding. Please check your connection and try again.");
          return;
        }
        setSessionError("Could not verify your session. Please try reloading the page.");
      })
      .finally(() => {
        if (fetchId !== fetchIdRef.current) return;
        setLoadingSession(false);
      });

    return () => {
      abort.abort();
    };
  }, [router]);

  const confirmSignOut = useCallback(async () => {
    setSigningOut(true);
    try {
      const res = await apiFetch("/v1/auth/signout", { method: "POST" });
      if (!res.ok) throw new Error("Sign out failed on server");
    } catch {
      // Clear cookie client-side as fallback even if server call fails
      document.cookie = "rcb_session=; Path=/; Max-Age=0";
    } finally {
      setUser(null);
      if (typeof window !== "undefined") {
        localStorage.removeItem("rcb_token");
      }
      setSigningOut(false);
      setSignOutOpen(false);
      router.push("/");
    }
  }, [router]);

  if (sessionError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-surface-1 px-6 text-center">
        <div className="rounded-[var(--radius-xl)] border border-[rgba(194,85,80,0.28)] bg-[rgba(194,85,80,0.06)] px-6 py-5 max-w-md">
          <p className="text-sm font-medium text-[var(--error)]">Connection issue</p>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">{sessionError}</p>
        </div>
        <Button variant="primary" onClick={() => window.location.reload()}>
          Reload page
        </Button>
      </div>
    );
  }

  if (loadingSession || !user) {
    return <AppChromeSkeleton />;
  }

  return (
    <div className="min-h-dvh bg-surface-1 text-fg">
      <Sidebar
        email={user.email}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onSignOut={() => setSignOutOpen(true)}
      />
      <div className="md:pl-[var(--workspace-sidebar-width)]">
        <TopBar
          email={user.email}
          onMenuClick={() => setMobileOpen(true)}
          onSignOut={() => setSignOutOpen(true)}
        />
        <main className="workspace-main px-6 py-9 md:px-12 md:py-11">
          <div className="mx-auto max-w-[min(1180px,100%)]">{children}</div>
        </main>
      </div>

      <Modal
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        title="Sign out?"
        description="You'll be returned to the sign-in page. Your saved resumes stay safe."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setSignOutOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={confirmSignOut} loading={signingOut}>
              Sign out
            </Button>
          </>
        }
      />
    </div>
  );
}

function AppChromeSkeleton() {
  return (
    <div className="flex min-h-dvh bg-surface-1 text-fg">
      <aside
        aria-hidden
        className="hidden shrink-0 border-r border-[var(--border-color)] bg-surface-1 md:flex md:w-[var(--workspace-sidebar-width)] md:flex-col md:gap-6 md:p-5"
      >
        <Skeleton className="mx-1 h-9 w-[70%]" />
        <div className="mt-8 space-y-2">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-10 w-full rounded-[var(--radius-lg)]" />
          ))}
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <header
          aria-hidden
          className="flex h-[3.75rem] shrink-0 items-center gap-3 border-b border-[var(--border-color)] bg-surface-1/90 px-4 backdrop-blur-md md:px-8"
        >
          <Skeleton className="h-11 w-11 shrink-0 rounded-[var(--radius-lg)] md:hidden" />
          <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-4 w-4 rounded-full opacity-70" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Skeleton className="hidden h-11 w-64 rounded-[var(--radius-lg)] md:inline-block" />
            <Skeleton className="size-11 rounded-[var(--radius-lg)]" />
            <Skeleton className="size-11 rounded-[var(--radius-lg)]" />
            <Skeleton className="h-11 w-[7.25rem] rounded-[var(--radius-lg)]" />
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-6 px-5 py-10 md:px-10 md:py-12">
          <div className="space-y-2">
            <Skeleton className="h-9 max-w-[18rem]" />
            <Skeleton className="h-5 max-w-[32rem]" />
          </div>
          <Skeleton className="h-48 w-full rounded-[var(--radius-xl)]" />
          <Skeleton className="h-72 w-full rounded-[var(--radius-xl)] md:max-w-[460px]" />
        </main>
      </div>
    </div>
  );
}
