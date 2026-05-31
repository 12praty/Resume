"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AtsResult, ResumeArtifact } from "@/lib/resume-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { ProgressSteps } from "@/components/ui/progress-steps";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/layout/page-header";
import { WorkspaceSnapshot } from "@/components/layout/workspace-snapshot";
import { useToast } from "@/components/ui/toast";
import {
  ArrowRight,
  CheckCircle,
  Copy,
  FileCheck,
  FileText,
  Save,
  Sparkles,
  Zap
} from "@/components/ui/icon";
import { AtsFeedback } from "@/components/builder/ats-feedback";
import { ResumeDisplay } from "@/components/builder/resume-display";
import { CoverLetterDisplay } from "@/components/builder/cover-letter-display";
import { cn } from "@/lib/cn";
import { apiFetch, readApiError } from "@/lib/api";

type NarrowResultTab = "ats" | "resume" | "letter";
type CompletionHighlight = "generate" | "save";

interface SavedResume {
  id: string;
  createdAt: string;
  atsScore: number | null;
  jobDescription: string;
}

const DEFAULT_JD =
  "We are hiring a Senior Full-Stack Engineer comfortable with Next.js, React, TypeScript, and Node. You'll build resilient APIs, ship UI features end-to-end, and partner with design on a polished SaaS product.";

const GENERATE_STEPS = [
  { key: "extract", label: "Extracting text from your PDF" },
  { key: "match", label: "Matching keywords to the job description" },
  { key: "tailor", label: "Tailoring resume bullets and summary" },
  { key: "letter", label: "Drafting your cover letter" },
  { key: "score", label: "Scoring against ATS filters" }
];

export default function BuilderPage() {
  const toast = useToast();

  const [jobDescription, setJobDescription] = useState(DEFAULT_JD);
  const [jdTouched, setJdTouched] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [resume, setResume] = useState<ResumeArtifact | null>(null);
  const [coverLetter, setCoverLetter] = useState<string | null>(null);
  const [ats, setAts] = useState<AtsResult | null>(null);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [extractedChars, setExtractedChars] = useState<number>(0);
  const [originalKeywordScore, setOriginalKeywordScore] = useState<number | null>(null);

  const [history, setHistory] = useState<SavedResume[] | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [narrowTab, setNarrowTab] = useState<NarrowResultTab>("ats");
  const [completionHighlight, setCompletionHighlight] = useState<CompletionHighlight | null>(
    null
  );

  const [cooldown, setCooldown] = useState(0);
  const cooldownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function startCooldown(seconds: number) {
    setCooldown(seconds);
    if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
    cooldownTimerRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
          cooldownTimerRef.current = null;
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  const resultsRef = useRef<HTMLDivElement>(null);

  // Cleanup cooldown timer on unmount
  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
    };
  }, []);

  // Fetch user's history → drives stats cards
  useEffect(() => {
    const abort = new AbortController();
    apiFetch("/v1/resumes", { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(await readApiError(r, `History failed: ${r.status}`));
        return r.json();
      })
      .then((j) => {
        setHistory((j?.items as SavedResume[]) ?? []);
        setHistoryError(null);
      })
      .catch((e) => {
        if (e.name === "AbortError") {
          setHistory([]);
          setHistoryError("Could not load history — request timed out. Reload to retry.");
          return;
        }
        setHistory([]);
        setHistoryError(e instanceof Error ? e.message : "Couldn't load history");
      });
    return () => {
      abort.abort();
    };
  }, [saved]);

  const jdLength = jobDescription.trim().length;
  const jdError = jdTouched && jdLength < 20 ? "At least 20 characters." : null;
  const canRun = jdLength >= 20 && Boolean(pdfFile) && !loading && cooldown === 0;

  const stats = useMemo(() => {
    const total = history?.length ?? 0;
    const scored = history?.filter((r) => typeof r.atsScore === "number") ?? [];
    const avg =
      scored.length > 0
        ? Math.round(
            scored.reduce((acc, r) => acc + (r.atsScore ?? 0), 0) / scored.length
          )
        : null;
    const last = history?.[0]?.createdAt ?? null;
    return { total, avg, cover: total, last };
  }, [history]);

  const onGenerate = useCallback(async () => {
    if (!pdfFile) return;
    if (jdLength < 20) {
      setJdTouched(true);
      return;
    }

    setLoading(true);
    setDone(false);
    setError(null);
    setResume(null);
    setCoverLetter(null);
    setAts(null);
    setExtractedText(null);
    setSaved(false);
    setCompletionHighlight(null);

    try {
      const form = new FormData();
      form.append("jobDescription", jobDescription);
      form.append("resumePdf", pdfFile);

      const res = await apiFetch("/v1/builder/generate-pdf", {
        method: "POST",
        body: form,
        timeout: 120000
      });
      if (!res.ok) {
        const errorText = await readApiError(res, `Request failed: ${res.status}`);
        throw new Error(errorText);
      }
      const json = await res.json().catch(() => {
        throw new Error("The server returned an unexpected response. Please try again.");
      });

      if (!json.resume || !json.coverLetter || !json.ats) {
        throw new Error("The server returned an incomplete response. Please try again.");
      }

      setResume(json.resume as ResumeArtifact);
      setCoverLetter(json.coverLetter as string);
      setAts(json.ats as AtsResult);
      setExtractedText(typeof json.extractedText === "string" ? json.extractedText : null);
      setExtractedChars(Number(json.extractedChars ?? 0));
      setOriginalKeywordScore(
        typeof json.originalKeywordScore === "number" ? json.originalKeywordScore : null
      );
      setDone(true);
      setCompletionHighlight("generate");
      toast.success(
        "Resume tailored",
        "Review ATS feedback, resume, and cover letter in the panels below."
      );
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (e) {
      const msg =
        e instanceof TypeError && e.message === "Failed to fetch"
          ? "Network error — check your internet connection and try again."
          : e instanceof DOMException && e.name === "AbortError"
            ? "Request timed out. The server may be busy — please try again."
            : e instanceof Error ? e.message : "Unknown error";
      setError(msg);
      toast.error("Generation failed", msg);
    } finally {
      setLoading(false);
      startCooldown(5);
    }
  }, [pdfFile, jobDescription, jdLength, toast]);

  const onSave = useCallback(async () => {
    if (!resume || !coverLetter || !pdfFile || saved) return;
    setSaving(true);
    try {
      const experience = extractedText ?? `Imported from PDF: ${pdfFile.name}` +
        (extractedChars
          ? ` (${extractedChars.toLocaleString()} chars extracted)`
          : "") +
        " — used as base for tailoring.";
      const res = await apiFetch("/v1/resumes", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          jobDescription,
          experience,
          resume,
          coverLetter,
          atsScore: ats?.score,
          atsFeedback: ats ?? null
        })
      });
      if (!res.ok) {
        throw new Error(await readApiError(res, `Save failed: ${res.status}`));
      }
      setSaved(true);
      setCompletionHighlight("save");
      toast.success("Saved to history");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Save failed";
      toast.error("Save failed", msg);
    } finally {
      setSaving(false);
    }
  }, [resume, coverLetter, pdfFile, saved, jobDescription, ats, extractedChars, extractedText, toast]);

  const onCopyCoverLetter = useCallback(async () => {
    if (!coverLetter) return;
    try {
      await navigator.clipboard.writeText(coverLetter);
      toast.success("Copied!", "Cover letter on your clipboard.");
    } catch {
      toast.error("Couldn't copy");
    }
  }, [coverLetter, toast]);

  const onReset = useCallback(() => {
    setResetOpen(false);
    setResume(null);
    setCoverLetter(null);
    setAts(null);
    setExtractedText(null);
    setOriginalKeywordScore(null);
    setCooldown(0);
    setError(null);
    setDone(false);
    setSaved(false);
    setCompletionHighlight(null);
    setJobDescription(DEFAULT_JD);
    setPdfFile(null);
    setJdTouched(false);
    toast.info("Form reset");
  }, [toast]);

  const hasResults = Boolean(resume && coverLetter && ats);
  const lastBuildLabel = stats.last ? formatRelative(new Date(stats.last)) : "—";

  return (
    <div className="animate-fade-up">
      <PageHeader
        kicker="Tailoring studio"
        title="Shape this application around one role"
        description="Paste the posting verbatim, upload your résumé as PDF, then read ATS notes and exports together — fewer tabs, less memory load."
        actions={
          <Button
            variant="secondary"
            size="md"
            onClick={() => setResetOpen(true)}
            disabled={loading}
          >
            Clear inputs
          </Button>
        }
      />

      <WorkspaceSnapshot
        loading={history === null}
        totalSaves={history === null ? 0 : stats.total}
        avgAts={stats.avg}
        lastBuildRelative={lastBuildLabel}
      />

      {historyError ? (
        <Card className="mb-6 border-[rgba(194,85,80,0.28)] bg-[rgba(194,85,80,0.04)] px-5 py-3">
          <p className="text-sm text-[var(--error)]">{historyError}</p>
        </Card>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,432px)_minmax(0,1fr)]">
        {/* Left: input column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Job description</CardTitle>
                <p className="mt-1 text-sm text-fg-muted">
                  Paste the full posting — keywords matter for ATS.
                </p>
              </div>
              <Badge tone="brand" withDot>
                Step 1
              </Badge>
            </CardHeader>
            <CardContent>
              <Textarea
                label="Posting"
                placeholder="Paste the job description here…"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                onBlur={() => setJdTouched(true)}
                rows={9}
                showCounter
                maxCounter={50000}
                error={jdError}
                hint={!jdError ? "Tip: include responsibilities, requirements, and any tech stack." : undefined}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Your resume</CardTitle>
                <p className="mt-1 text-sm text-fg-muted">
                  We extract your experience and tailor it to the posting.
                </p>
              </div>
              <Badge tone="brand" withDot>
                Step 2
              </Badge>
            </CardHeader>
            <CardContent>
              <FileDropzone
                file={pdfFile}
                onFileChange={setPdfFile}
                label="Drop your resume PDF"
                hint="PDF · up to 10 MB"
              />
            </CardContent>
          </Card>

          <div className="sticky bottom-5 z-10 flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--border-color)] bg-surface-2/95 p-4 shadow-[var(--shadow-sm)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 px-1 text-xs text-fg-muted">
              <Zap size={14} className="text-[var(--brand-primary)]" />
              <span>
                {cooldown > 0
                  ? `Please wait ${cooldown}s before next generation`
                  : !pdfFile
                    ? "Upload your resume to enable Generate"
                    : jdLength < 20
                      ? "Add more detail to the job description"
                      : "Ready to generate"}
              </span>
            </div>
            <Button
              size="lg"
              onClick={onGenerate}
              disabled={!canRun}
              loading={loading}
              trailingIcon={!loading && cooldown === 0 ? <ArrowRight size={16} /> : undefined}
            >
              {loading ? "Generating…" : cooldown > 0 ? `Wait ${cooldown}s` : "Generate"}
            </Button>
          </div>
        </div>

        {/* Right: results column */}
        <div ref={resultsRef} className="space-y-6">
          {loading ? (
            <ProgressSteps steps={GENERATE_STEPS} active={loading} done={done} />
          ) : null}

          {error ? (
            <Card className="border-[rgba(194,85,80,0.28)] bg-[rgba(194,85,80,0.04)]">
              <div className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[rgba(194,85,80,0.1)] text-[var(--error)]">
                  <FileText size={16} />
                </span>
                <div>
                  <div className="font-medium text-[var(--error)]">
                    Something went wrong
                  </div>
                  <p className="mt-0.5 text-sm text-fg-muted">{error}</p>
                </div>
              </div>
            </Card>
          ) : null}

          {!loading && !hasResults && !error ? (
            <EmptyState
              icon={<Sparkles size={28} />}
              title="No tailored resume yet"
              description="Paste a job description and upload your resume, then hit Generate. Results appear here in about 10 seconds."
              actions={
                <Badge tone="default" withDot>
                  Waiting for input
                </Badge>
              }
            />
          ) : null}

          {hasResults ? (
            <div className="space-y-6 stagger">
              {completionHighlight ? (
                <div
                  className={cn(
                    "flex items-center gap-2.5 rounded-[var(--radius-lg)] border px-4 py-3 text-sm shadow-[var(--shadow-xs)]",
                    "border-[rgba(34,160,116,0.35)] bg-[rgba(34,160,116,0.07)] text-fg"
                  )}
                  role="status"
                >
                  <CheckCircle
                    size={18}
                    strokeWidth={1.75}
                    className="shrink-0 text-[var(--success)]"
                  />
                  <span>
                    {completionHighlight === "generate"
                      ? "Tailored resume ready — ATS, tailored bullets, and cover letter are below."
                      : "Added to history — reopen this save anytime from History."}
                  </span>
                </div>
              ) : null}

              <div className="hidden flex-col gap-6 lg:flex">
                <AtsFeedback
                  ats={ats!}
                  originalScore={originalKeywordScore ?? undefined}
                  description="Keyword coverage and recommended edits to land more interviews."
                />
                <ResumeDisplay
                  resume={resume!}
                  description="Rewritten summary, keyword-aligned bullets, and matched skills."
                  actions={
                    <Button
                      variant={saved ? "secondary" : "primary"}
                      size="md"
                      onClick={onSave}
                      loading={saving}
                      disabled={saved}
                      leadingIcon={saved ? <FileCheck size={14} /> : <Save size={14} />}
                    >
                      {saved ? "Saved!" : "Save to history"}
                    </Button>
                  }
                />
                <CoverLetterDisplay
                  coverLetter={coverLetter!}
                  description="Drafted in your tone and tailored to the role."
                  actions={
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={onCopyCoverLetter}
                      leadingIcon={<Copy size={14} />}
                    >
                      Copy
                    </Button>
                  }
                />
              </div>

              <div className="lg:hidden">
                <div
                  role="tablist"
                  aria-label="Result sections"
                  className="flex gap-1 rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-2/90 p-1"
                >
                  {(
                    [
                      ["ats", "ATS"],
                      ["resume", "Resume"],
                      ["letter", "Letter"]
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={narrowTab === id}
                      id={`result-tab-${id}`}
                      onClick={() => setNarrowTab(id)}
                      className={cn(
                        "min-h-11 flex-1 rounded-[var(--radius-md)] px-2 text-xs font-semibold uppercase tracking-[0.06em] transition-colors duration-150",
                        narrowTab === id
                          ? "bg-surface-1 text-fg shadow-[var(--shadow-xs)]"
                          : "text-fg-muted hover:bg-surface-3/70 hover:text-fg"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div
                  role="tabpanel"
                  aria-labelledby={`result-tab-${narrowTab}`}
                  className="mt-4"
                >
                  {narrowTab === "ats" ? (
                    <AtsFeedback
                      ats={ats!}
                      originalScore={originalKeywordScore ?? undefined}
                      description="Keyword coverage and recommended edits to land more interviews."
                    />
                  ) : null}
                  {narrowTab === "resume" ? (
                    <ResumeDisplay
                      resume={resume!}
                      description="Rewritten summary, keyword-aligned bullets, and matched skills."
                      actions={
                        <Button
                          variant={saved ? "secondary" : "primary"}
                          size="md"
                          onClick={onSave}
                          loading={saving}
                          disabled={saved}
                          leadingIcon={saved ? <FileCheck size={14} /> : <Save size={14} />}
                        >
                          {saved ? "Saved!" : "Save to history"}
                        </Button>
                      }
                    />
                  ) : null}
                  {narrowTab === "letter" ? (
                    <CoverLetterDisplay
                      coverLetter={coverLetter!}
                      description="Drafted in your tone and tailored to the role."
                      actions={
                        <Button
                          variant="secondary"
                          size="md"
                          onClick={onCopyCoverLetter}
                          leadingIcon={<Copy size={14} />}
                        >
                          Copy
                        </Button>
                      }
                    />
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset the form?"
        description="The job description, file, and any generated content will be cleared. Saved history is not affected."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={onReset}>
              Reset
            </Button>
          </>
        }
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function formatRelative(d: Date): string {
  const diff = Date.now() - d.getTime();
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return d.toLocaleDateString();
}
