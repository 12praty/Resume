"use client";

import type { ReactNode } from "react";
import type { ResumeArtifact } from "@/lib/resume-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ResumeDisplayProps {
  resume: ResumeArtifact;
  description?: string;
  actions?: ReactNode;
  id?: string;
}

export function ResumeDisplay({ resume, description, actions, id }: ResumeDisplayProps) {
  return (
    <Card id={id}>
      <CardHeader>
        <div>
          <CardTitle>Tailored resume</CardTitle>
          {description ? (
            <p className="mt-1 text-sm text-fg-muted">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </CardHeader>
      <CardContent className="space-y-5">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.06em] text-fg-subtle">
            Summary
          </div>
          <p className="mt-2 text-sm leading-7 text-fg">{resume.summary}</p>
        </div>

        <div>
          <div className="text-xs font-medium uppercase tracking-[0.06em] text-fg-subtle">
            Bullets
          </div>
          <ul className="mt-2 space-y-2 text-sm text-fg">
            {resume.bullets.map((b, i) => (
              <li key={i} className="flex items-start gap-2 leading-7">
                <span className="mt-2 inline-block size-1.5 shrink-0 rounded-full bg-[var(--brand-primary)]" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        {resume.skills?.length ? (
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.06em] text-fg-subtle">
              Skills
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {resume.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-[var(--radius-md)] border border-[var(--border-color)] bg-surface-1/60 px-2 py-1 text-xs text-fg"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
