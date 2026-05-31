import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { LinkButton } from "@/components/ui/link-button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  FileCheck,
  FileText,
  Sparkles,
  Target,
  TrendingUp,
  Zap
} from "@/components/ui/icon";

export default function LandingPage() {
  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-mesh text-fg">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-50" />

      <header className="sticky top-0 z-30 border-b border-[var(--border-color)] bg-surface-2/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-10">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--brand-primary)] text-white shadow-[var(--shadow-xs)] ring-1 ring-black/5">
              <Sparkles size={17} strokeWidth={1.75} />
            </span>
            <span className="font-display text-[15px] font-semibold tracking-tight">
              Resume Builder
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/builder"
              className="hidden h-10 items-center rounded-[var(--radius-lg)] px-3.5 text-sm text-fg-muted transition-colors duration-150 hover:bg-surface-3 hover:text-fg sm:inline-flex"
            >
              Builder
            </Link>
            <Link
              href="/sign-in"
              className="hidden h-10 items-center rounded-[var(--radius-lg)] px-3.5 text-sm text-fg-muted transition-colors duration-150 hover:bg-surface-3 hover:text-fg sm:inline-flex"
            >
              Sign in
            </Link>
            <LinkButton href="/sign-up" size="sm" variant="primary">
              Get started
            </LinkButton>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-20 md:px-10 md:py-28">
        <div className="grid items-center gap-16 lg:grid-cols-[1.06fr_0.94fr]">
          <div className="animate-fade-up space-y-0">
            <Badge tone="brand" withDot className="mb-6">
              AI-tailored resume + cover letter
            </Badge>
            <h1 className="font-display text-[2.375rem] font-semibold leading-[1.08] tracking-[-0.035em] text-balance sm:text-5xl md:text-[3.125rem]">
              Paste a job description.{" "}
              <span className="text-fg-muted">Land more interviews.</span>
            </h1>
            <p className="mt-6 max-w-lg text-[1.0625rem] leading-7 text-fg-muted md:text-lg md:leading-relaxed">
              Tailored bullets, a cover-letter draft in your tone, and an ATS score with the exact edits
              to make — in under 30 seconds.
            </p>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
              <LinkButton
                href="/builder"
                size="lg"
                trailingIcon={<ArrowRight size={16} strokeWidth={1.75} />}
              >
                Try the builder
              </LinkButton>
              <LinkButton href="/sign-up" size="lg" variant="secondary">
                Create free account
              </LinkButton>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-2 text-[12px] text-fg-subtle">
              <span className="inline-flex items-center gap-2">
                <Zap size={13} strokeWidth={1.75} className="text-[var(--brand-primary)]" /> 30-second
                drafts
              </span>
              <span className="inline-flex items-center gap-2">
                <Target size={13} strokeWidth={1.75} className="text-fg-muted" /> ATS-aware scoring
              </span>
              <span className="inline-flex items-center gap-2">
                <FileCheck size={13} strokeWidth={1.75} className="text-fg-muted" /> Versioned per job
              </span>
            </div>
          </div>

          <PreviewCard />
        </div>

        <section className="mt-28 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 stagger">
          <FeatureCard
            icon={<FileText size={18} strokeWidth={1.75} />}
            title="Keyword-aligned bullets"
            body="Rewrites every bullet to hit the keywords recruiters scan for first."
          />
          <FeatureCard
            icon={<Target size={18} strokeWidth={1.75} />}
            title="ATS score + fixes"
            body="See exactly which keywords you're missing and the edits to add them."
          />
          <FeatureCard
            icon={<TrendingUp size={18} strokeWidth={1.75} />}
            title="Tone-matched cover letter"
            body="A first draft you actually want to send — not a template."
          />
          <FeatureCard
            icon={<FileCheck size={18} strokeWidth={1.75} />}
            title="Versions per job"
            body="Save every tailored resume and revisit your saved drafts anytime."
          />
        </section>
      </main>

      <footer className="border-t border-[var(--border-color)] py-10 text-center text-[12px] text-fg-subtle">
        © {new Date().getFullYear()} Resume Builder · Built with Next.js
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  body
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <Card interactive>
      <div className="flex size-11 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-3/60 text-fg-muted">
        {icon}
      </div>
      <div className="mt-5 font-display text-[15px] font-semibold tracking-tight">{title}</div>
      <p className="mt-2 text-sm leading-relaxed text-fg-muted">{body}</p>
    </Card>
  );
}

function PreviewCard() {
  return (
    <div className="relative animate-fade-up [animation-delay:90ms]">
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-3 -z-10 rounded-[var(--radius-2xl)] bg-gradient-to-br from-[var(--surface-3)] to-transparent opacity-80"
      />
      <div className="rounded-[var(--radius-xl)] border border-[var(--border-color)] bg-surface-2 p-6 shadow-[var(--shadow-md)] ring-1 ring-black/[0.02] dark:ring-white/[0.04]">
        <div className="flex items-center gap-2 border-b border-[var(--border-color)] pb-4">
          <span className="size-2 rounded-full bg-fg-muted/25" />
          <span className="size-2 rounded-full bg-fg-muted/20" />
          <span className="size-2 rounded-full bg-fg-muted/15" />
          <div className="ml-2 min-w-0 flex-1 truncate font-mono text-[11px] text-fg-subtle">
            resume-tailored.pdf
          </div>
          <Badge tone="success" withDot>
            ATS 87
          </Badge>
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.05em] text-fg-subtle">
              Summary
            </div>
            <p className="mt-2 text-sm leading-7 text-fg">
              Senior full-stack engineer with 6+ years building production Next.js, React, and Node
              services. Shipped a polished SaaS that scaled from 0 to 50k weekly users.
            </p>
          </div>

          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.05em] text-fg-subtle">
              Bullets
            </div>
            <ul className="mt-3 space-y-2.5 text-sm text-fg">
              {[
                "Cut p95 latency 38% by replacing REST gateway with typed RPC.",
                "Led migration to Next.js App Router across 14 surfaces.",
                "Mentored 4 mid-level engineers; one promoted within 6 months."
              ].map((b) => (
                <li key={b} className="flex items-start gap-2.5 leading-7">
                  <span className="mt-[0.65rem] inline-block size-1 shrink-0 rounded-full bg-[var(--brand-primary)]/60" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["Next.js", "React", "TypeScript", "Node", "Postgres", "AWS"].map((s) => (
              <span
                key={s}
                className="rounded-[var(--radius-md)] border border-[var(--border-color)] bg-surface-3/35 px-2.5 py-1 text-[11px] font-medium tracking-tight text-fg-muted"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
