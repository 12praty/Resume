"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Copy } from "@/components/ui/icon";
import type { AtsResult, ResumeArtifact } from "@/lib/resume-types";
import { AtsFeedback } from "@/components/builder/ats-feedback";
import { ResumeDisplay } from "@/components/builder/resume-display";
import { CoverLetterDisplay } from "@/components/builder/cover-letter-display";

export function SavedResumeView({
  jobDescription,
  experience,
  resume,
  coverLetter,
  ats,
  savedAtLabel,
  onCopyCoverLetter
}: {
  jobDescription: string;
  experience?: string | null;
  resume: ResumeArtifact;
  coverLetter: string;
  ats: AtsResult | null;
  savedAtLabel: string;
  onCopyCoverLetter: () => void;
}) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Job posting</CardTitle>
          <p className="mt-1 text-sm text-fg-muted">Saved {savedAtLabel}</p>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm leading-7 text-fg">{jobDescription}</p>
          {experience ? (
            <div className="mt-5 border-t border-[var(--border-color)] pt-5">
              <div className="text-xs font-medium uppercase tracking-[0.06em] text-fg-subtle">
                Source note
              </div>
              <p className="mt-2 text-xs leading-relaxed text-fg-muted">{experience}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {ats ? (
        <AtsFeedback
          ats={ats}
          description="Keyword coverage and recommended edits saved with this version."
          id="saved-ats"
        />
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-sm text-fg-muted">
            No ATS breakdown was stored for this version.
          </CardContent>
        </Card>
      )}

      <ResumeDisplay
        resume={resume}
        description="Summary, bullets, and skills from this generation."
        id="saved-resume"
      />

      <CoverLetterDisplay
        coverLetter={coverLetter}
        description="Saved draft for this posting."
        id="saved-cover"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={onCopyCoverLetter}
            leadingIcon={<Copy size={14} />}
          >
            Copy
          </Button>
        }
      />
    </div>
  );
}
