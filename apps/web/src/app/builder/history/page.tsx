"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/link-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowRight,
  FileText,
  History as HistoryIcon,
  Plus
} from "@/components/ui/icon";
import { apiFetch, readApiError } from "@/lib/api";

interface SavedResume {
  id: string;
  createdAt: string;
  atsScore: number | null;
  jobDescription: string;
  coverLetter?: string;
}

export default function HistoryPage() {
  const [items, setItems] = useState<SavedResume[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    apiFetch("/v1/resumes", { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(await readApiError(r, `Failed: ${r.status}`));
        return (await r.json()) as { items: SavedResume[] };
      })
      .then((j) => {
        setItems(j.items);
      })
      .catch((e) => {
        if (e.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Couldn't load history");
      });
    return () => {
      abort.abort();
    };
  }, []);

  return (
    <div className="animate-fade-up">
      <PageHeader
        kicker="Versions"
        title="Reopen saves without retracing steps"
        description="Pick a row to land on the full snapshot: posting text, ATS readout, rewritten résumé, and letter — then copy or riff in Tailor."
        actions={
          <LinkButton href="/builder" leadingIcon={<Plus size={14} />} size="md">
            New tailoring
          </LinkButton>
        }
      />

      {error ? (
        <Card className="border-[rgba(194,85,80,0.28)] bg-[rgba(194,85,80,0.04)]">
          <div className="text-sm font-medium text-[var(--error)]">{error}</div>
        </Card>
      ) : items === null ? (
        <HistorySkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon size={28} />}
          title="No saved resumes yet"
          description="Generate a tailored resume on the Builder page, then click 'Save to history' to keep it here."
          actions={
            <LinkButton href="/builder" leadingIcon={<Plus size={14} />} size="md">
              Build your first resume
            </LinkButton>
          }
        />
      ) : (
        <HistoryTable items={items} />
      )}
    </div>
  );
}

function HistoryTable({ items }: { items: SavedResume[] }) {
  const router = useRouter();

  function go(id: string) {
    router.push(`/builder/history/${id}`);
  }

  return (
    <Card className="overflow-hidden p-0">
      {/* Desktop table */}
      <div className="hidden md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface-3/50">
              {["Job", "ATS score", "Status", "Created", ""].map((h) => (
                <th
                  key={h}
                  className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-subtle"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr
                key={item.id}
                tabIndex={0}
                role="link"
                aria-label={`Open saved resume for ${firstLine(item.jobDescription)}`}
                onClick={() => go(item.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    go(item.id);
                  }
                }}
                className="group min-h-[48px] cursor-pointer border-t border-[var(--border-color)] transition-colors duration-150 hover:bg-surface-3/45 focus-visible:bg-surface-3/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-ring)]"
              >
                <td className="px-5 py-4 align-middle">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-color)] bg-surface-3/80 text-fg-muted md:size-8">
                      <FileText size={14} />
                    </span>
                    <div className="min-w-0 max-w-[42ch]">
                      <div className="truncate text-sm font-medium text-fg">
                        {firstLine(item.jobDescription)}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-xs text-fg-muted">
                        {item.jobDescription}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-4 align-middle">
                  {typeof item.atsScore === "number" ? (
                    <span className="font-display text-base font-semibold tabular-nums text-fg">
                      {item.atsScore}
                      <span className="text-fg-subtle text-xs font-normal">/100</span>
                    </span>
                  ) : (
                    <span className="text-fg-subtle text-xs">—</span>
                  )}
                </td>
                <td className="px-5 py-4 align-middle">
                  <StatusBadge atsScore={item.atsScore} />
                </td>
                <td className="px-5 py-4 align-middle text-xs text-fg-muted tabular-nums">
                  {new Date(item.createdAt).toLocaleString()}
                </td>
                <td className="px-5 py-4 align-middle">
                  <span className="inline-flex min-h-[44px] items-center gap-1 text-xs font-medium text-[var(--brand-primary)] tabular-nums">
                    Open <ArrowRight size={12} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile list */}
      <ul className="divide-y divide-[var(--border-color)] md:hidden">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => go(item.id)}
              className="flex w-full flex-col gap-2 p-4 text-left transition-colors hover:bg-surface-3/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-ring)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-fg">
                    {firstLine(item.jobDescription)}
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-xs text-fg-muted">
                    {item.jobDescription}
                  </div>
                </div>
                {typeof item.atsScore === "number" ? (
                  <div className="font-display text-lg font-semibold tabular-nums text-fg">
                    {item.atsScore}
                  </div>
                ) : null}
              </div>
              <div className="flex items-center justify-between">
                <StatusBadge atsScore={item.atsScore} />
                <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--brand-primary)]">
                  Open <ArrowRight size={12} />
                </span>
              </div>
              <span className="text-[11px] text-fg-subtle tabular-nums">
                {new Date(item.createdAt).toLocaleString()}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function StatusBadge({ atsScore }: { atsScore: number | null }) {
  if (atsScore === null || atsScore === undefined) {
    return (
      <Badge tone="default" withDot>
        Queued
      </Badge>
    );
  }
  if (atsScore >= 80) {
    return (
      <Badge tone="success" withDot>
        Excellent
      </Badge>
    );
  }
  if (atsScore >= 60) {
    return (
      <Badge tone="warning" withDot>
        Solid
      </Badge>
    );
  }
  return (
    <Badge tone="error" withDot>
      Needs work
    </Badge>
  );
}

function HistorySkeleton() {
  return (
    <Card className="overflow-hidden p-0">
      <div className="hidden md:block">
        <div className="grid grid-cols-[2fr_1fr_1fr_1.2fr] gap-4 bg-surface-3/60 px-5 py-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-3 w-20" />
          ))}
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="grid grid-cols-[2fr_1fr_1fr_1.2fr] gap-4 border-t border-[var(--border-color)] px-5 py-4"
          >
            <div className="space-y-2">
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-2.5 w-1/2" />
            </div>
            <Skeleton className="h-5 w-12" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="space-y-3 p-4 md:hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    </Card>
  );
}

function firstLine(text: string): string {
  const t = text.trim().split(/\n|\.\s|—/)[0] ?? text;
  return t.length > 80 ? `${t.slice(0, 80)}…` : t;
}
