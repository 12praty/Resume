"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/ui/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { Lock, Mail } from "@/components/ui/icon";
import { apiFetch, readApiError } from "@/lib/api";

export default function SignInPage() {
  const router = useRouter();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ email: false, password: false });
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const passwordValid = password.length >= 1;

  const emailError = touched.email && !emailValid ? "Enter a valid email." : null;
  const passwordError =
    touched.password && !passwordValid ? "Password is required." : null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setTouched({ email: true, password: true });
    if (!emailValid || !passwordValid) return;

    setLoading(true);
    setSubmitError(null);
    try {
      const trimmedEmail = email.trim();
      const res = await apiFetch("/v1/auth/signin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password })
      });
      if (!res.ok) throw new Error(await readApiError(res, `Sign in failed (${res.status})`));
      const json = await res.json().catch(() => ({}));
      if (json.token) {
        localStorage.setItem("rcb_token", json.token);
      }
      toast.success("Welcome back");
      router.push("/builder");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign in failed";
      setSubmitError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        <>
          New here?{" "}
          <Link
            className="font-medium text-[var(--brand-primary)] underline-offset-[3px] decoration-[var(--brand-primary)]/35 transition-colors duration-150 hover:underline hover:decoration-[var(--brand-primary)]/55"
            href="/sign-up"
          >
            Create an account
          </Link>
          .
        </>
      }
      footer={<>Personal demo · no formal legal pages linked yet.</>}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Email"
          placeholder="you@company.com"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
          leadingIcon={<Mail size={16} />}
          error={emailError}
          required
        />
        <div>
          <Input
            label="Password"
            placeholder="Your password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            leadingIcon={<Lock size={16} />}
            error={passwordError}
            required
          />
          <div className="mt-2 text-right">
            <span className="text-xs text-fg-subtle">
              Password reset isn&apos;t available in this demo.
            </span>
          </div>
        </div>

        {submitError ? (
          <div
            role="alert"
            className="rounded-[var(--radius-lg)] border border-[rgba(194,85,80,0.28)] bg-[rgba(194,85,80,0.06)] px-4 py-2.5 text-sm text-[var(--error)]"
          >
            {submitError}
          </div>
        ) : null}

        <Button type="submit" loading={loading} fullWidth size="lg">
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}
