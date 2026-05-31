"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SavedResumeView } from "@/components/builder/saved-resume-view";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft } from "@/components/ui/icon";
import {
  normalizeAts,
  normalizeResumeArtifact,
  type AtsResult
} from "@/lib/resume-types";
import { useToast } from "@/components/ui/toast";
import { LinkButton } from "@/components/ui/link-button";
import { apiFetch, readApiError } from "@/lib/api";

interface ApiResume {
  id: string;
  createdAt: string;
  jobDescription: string;
  experience: string;
  resumeJson: unknown;
  coverLetter: string;
  atsScore: number | null;
  atsFeedback: unknown;
}

export default function HistoryDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const toast = useToast();

  const [data, setData] = useState<ApiResume | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const abort = new AbortController();
    apiFetch(`/v1/resumes/${encodeURIComponent(id)}`, { signal: abort.signal })
      .then(async (r) => {
        if (r.status === 404) throw new Error("That saved resume was not found.");
        if (!r.ok) throw new Error(await readApiError(r, `Could not load (${r.status}).`));
        return (await r.json()) as ApiResume;
      })
      .then((row) => {
        setData(row);
      })
      .catch((e) => {
        if (e.name === "AbortError") return;
        setError(e instanceof Error ? e.message : "Couldn't load resume");
      })
      .finally(() => {
        setLoading(false);
      });

    return () => {
      abort.abort();
    };
  }, [id]);

  async function onCopyCoverLetter() {
    if (!data?.coverLetter) return;
    try {
      await navigator.clipboard.writeText(data.coverLetter);
      toast.success("Copied!", "Cover letter on your clipboard.");
    } catch {
      toast.error("Couldn't copy");
    }
  }

  if (!id) {
    return (
      <div className="animate-fade-up">
        <PageHeader title="Invalid link" />
        <LinkButton href="/builder/history" leadingIcon={<ArrowLeft size={14} />} variant="secondary">
          Back to history
        </LinkButton>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="animate-fade-up space-y-8">
        <Skeleton className="h-24 w-full max-w-lg" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="animate-fade-up">
        <PageHeader title="Couldn't open resume" />
        <Card className="border-[rgba(194,85,80,0.28)] bg-[rgba(194,85,80,0.04)] px-6 py-4">
          <p className="text-sm text-fg-muted">{error ?? "Something went wrong."}</p>
        </Card>
        <div className="mt-4">
          <LinkButton href="/builder/history" leadingIcon={<ArrowLeft size={14} />} variant="secondary">
            Back to history
          </LinkButton>
        </div>
      </div>
    );
  }

  const resume = normalizeResumeArtifact(data.resumeJson);
  if (!resume) {
    return (
      <div className="animate-fade-up">
        <PageHeader title="Unreadable resume" />
        <p className="text-sm text-fg-muted">Stored data could not be displayed.</p>
        <Link href="/builder/history" className="mt-4 inline-block text-sm text-[var(--brand-primary)]">
          ← History
        </Link>
      </div>
    );
  }

  let ats: AtsResult | null = normalizeAts(data.atsFeedback, data.atsScore);
  if (!ats && data.atsScore != null && typeof data.atsScore === "number") {
    ats = { score: data.atsScore, strengths: [], gaps: [], suggestedEdits: [] };
  }

  const savedAt = new Date(data.createdAt).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  });

  return (
    <div className="animate-fade-up">
      <div className="mb-6">
        <Link
          href="/builder/history"
          className="inline-flex items-center gap-2 text-sm text-fg-muted transition-colors hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] rounded-md"
        >
          <ArrowLeft size={14} /> Back to history
        </Link>
      </div>
      <PageHeader
        kicker="Read-only snapshot"
        title="Everything from that run — frozen in time"
        description={`Captured ${savedAt}. Nothing here edits your live Tailor drafts; duplicate context if you iterate again.`}
      />
      <SavedResumeView
        jobDescription={data.jobDescription}
        experience={data.experience}
        resume={resume}
        coverLetter={data.coverLetter}
        ats={ats}
        savedAtLabel={savedAt}
        onCopyCoverLetter={onCopyCoverLetter}
      />
    </div>
  );
}
