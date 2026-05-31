"use client";

import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/cn";

interface CoverLetterDisplayProps {
  coverLetter: string;
  description?: string;
  actions?: ReactNode;
  id?: string;
}

export function CoverLetterDisplay({ coverLetter, description, actions, id }: CoverLetterDisplayProps) {
  return (
    <Card id={id}>
      <CardHeader>
        <div>
          <CardTitle>Cover letter</CardTitle>
          {description ? (
            <p className="mt-1 text-sm text-fg-muted">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </CardHeader>
      <CardContent>
        <div
          className={cn(
            "rounded-[var(--radius-md)] border border-[var(--border-color)] bg-surface-1/60 p-4 font-mono text-[13px] leading-7 text-fg whitespace-pre-wrap"
          )}
        >
          {coverLetter}
        </div>
      </CardContent>
    </Card>
  );
}
