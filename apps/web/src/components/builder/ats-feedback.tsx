"use client";

import type { AtsResult } from "@/lib/resume-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ui/score-ring";

interface AtsFeedbackProps {
  ats: AtsResult;
  originalScore?: number;
  description?: string;
  id?: string;
}

export function AtsFeedback({ ats, originalScore, description, id }: AtsFeedbackProps) {
  const tone = ats.score >= 80 ? "success" : ats.score >= 60 ? "warning" : "error";
  const verdict =
    ats.score >= 80 ? "Excellent match" : ats.score >= 60 ? "Solid match" : "Needs work";
  const improvement =
    originalScore != null ? ats.score - originalScore : null;

  return (
    <Card id={id}>
      <CardHeader>
        <div>
          <CardTitle>ATS feedback</CardTitle>
          {description ? (
            <p className="mt-1 text-sm text-fg-muted">{description}</p>
          ) : null}
          {originalScore != null ? (
            <p className="mt-1 text-xs text-fg-subtle">
              Original keyword match: {originalScore}%
              {improvement != null ? (
                improvement > 0
                  ? ` → Tailored: ${ats.score}% (+${improvement})`
                  : improvement === 0
                    ? ` → Tailored: ${ats.score}%`
                    : ` → Tailored: ${ats.score}% (${improvement})`
              ) : null}
            </p>
          ) : null}
        </div>
        <ScoreRing score={ats.score} tone={tone} />
      </CardHeader>
      <CardContent>
        <Badge tone={tone} withDot>
          {verdict}
        </Badge>

        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.06em] text-fg-subtle">
              Strengths
            </div>
            <ul className="mt-2 space-y-1.5 text-sm text-fg">
              {ats.strengths.length ? (
                ats.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 inline-block size-1.5 rounded-full bg-[var(--success)]" />
                    <span className="text-fg-muted">{s}</span>
                  </li>
                ))
              ) : (
                <li className="text-sm text-fg-subtle">No strengths recorded.</li>
              )}
            </ul>
          </div>
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.06em] text-fg-subtle">
              Keyword gaps
            </div>
            <ul className="mt-2 space-y-1.5 text-sm">
              {ats.gaps.length ? (
                ats.gaps.map((g, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 inline-block size-1.5 rounded-full bg-[var(--warning)]" />
                    <span className="text-fg-muted">{g}</span>
                  </li>
                ))
              ) : (
                <li className="text-sm text-fg-subtle">None listed.</li>
              )}
            </ul>
          </div>
        </div>

        {ats.suggestedEdits.length ? (
          <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--border-color)] bg-surface-1/60 p-4">
            <div className="text-xs font-medium uppercase tracking-[0.06em] text-fg-subtle">
              Suggested edits
            </div>
            <ul className="mt-2 space-y-1.5 text-sm text-fg-muted">
              {ats.suggestedEdits.map((e, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 inline-block size-1.5 rounded-full bg-[var(--brand-primary)]" />
                  <span>{e}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
