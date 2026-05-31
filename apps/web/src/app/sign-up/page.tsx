"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthShell } from "@/components/ui/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordStrength } from "@/components/ui/password-strength";
import { useToast } from "@/components/ui/toast";
import { Lock, Mail } from "@/components/ui/icon";
import { apiFetch, readApiError } from "@/lib/api";

const PASSWORD_MAX = 72;

export default function SignUpPage() {
  const router = useRouter();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false, confirm: false });
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordValid = password.length >= 8 && password.length <= PASSWORD_MAX;
  const passwordsMatch = password === confirmPassword;

  const emailError = touched.email && !emailValid ? "Enter a valid email." : null;
  const passwordError =
    touched.password && !passwordValid
      ? password.length > PASSWORD_MAX
        ? "Password must be at most 72 characters."
        : "Use at least 8 characters."
      : null;
  const confirmError =
    touched.confirm && confirmPassword.length > 0 && !passwordsMatch
      ? "Passwords do not match."
      : null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setTouched({ email: true, password: true, confirm: true });
    if (!emailValid || !passwordValid || !passwordsMatch || !agree) return;

    setLoading(true);
    setSubmitError(null);
    try {
      const trimmedEmail = email.trim();
      const res = await apiFetch("/v1/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password })
      });
      if (!res.ok) {
        throw new Error(await readApiError(res, "Sign up failed"));
      }
      const json = await res.json().catch(() => ({}));
      if (json.token) {
        localStorage.setItem("rcb_token", json.token);
      }
      toast.success("Account created", "Let's tailor your first resume.");
      router.push("/builder");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign up failed";
      setSubmitError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle={
        <>
          Already a user?{" "}
          <Link
            className="font-medium text-[var(--brand-primary)] underline-offset-[3px] decoration-[var(--brand-primary)]/35 transition-colors duration-150 hover:underline hover:decoration-[var(--brand-primary)]/55"
            href="/sign-in"
          >
            Sign in
          </Link>
          .
        </>
      }
      footer={<>Free forever for personal projects · No credit card required</>}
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
            placeholder="At least 8 characters"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            leadingIcon={<Lock size={16} />}
            error={passwordError}
            required
          />
          {password.length > 0 && !passwordError ? (
            <PasswordStrength value={password} />
          ) : null}
        </div>
        <Input
          label="Confirm password"
          placeholder="Re-enter your password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
          leadingIcon={<Lock size={16} />}
          error={confirmError}
          required
        />

        <label className="flex cursor-pointer items-start gap-3 rounded-[var(--radius-lg)] py-3 text-xs text-fg-muted -mx-1 px-1">
          <input
            type="checkbox"
            checked={agree}
            onChange={(e) => setAgree(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 cursor-pointer rounded border-[var(--border-strong)] bg-surface-2 accent-[var(--brand-primary)] md:size-4"
          />
          <span className="leading-relaxed">
            I understand this demo stores account credentials for sign-in only. Formal Terms of Service
            and Privacy Policy links are not configured yet.
          </span>
        </label>

        {submitError ? (
          <div
            role="alert"
            className="rounded-[var(--radius-lg)] border border-[rgba(194,85,80,0.28)] bg-[rgba(194,85,80,0.06)] px-4 py-2.5 text-sm text-[var(--error)]"
          >
            {submitError}
          </div>
        ) : null}

        <Button
          type="submit"
          loading={loading}
          disabled={!agree}
          fullWidth
          size="lg"
        >
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
