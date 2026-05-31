/** Shared shapes for tailored resume payloads (builder + saved history). */
export type ResumeArtifact = {
  summary: string;
  bullets: string[];
  skills?: string[];
};
export type AtsResult = {
  score: number;
  strengths: string[];
  gaps: string[];
  suggestedEdits: string[];
};

export function normalizeAts(raw: unknown, scoreFallback?: number | null): AtsResult | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const score = typeof o.score === "number" ? o.score : scoreFallback ?? 0;
  const strengths = Array.isArray(o.strengths) ? o.strengths.filter((x) => typeof x === "string") : [];
  const gaps = Array.isArray(o.gaps) ? o.gaps.filter((x) => typeof x === "string") : [];
  const suggestedEdits = Array.isArray(o.suggestedEdits)
    ? o.suggestedEdits.filter((x) => typeof x === "string")
    : [];
  return { score, strengths, gaps, suggestedEdits };
}

export function normalizeResumeArtifact(raw: unknown): ResumeArtifact | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const summary = typeof o.summary === "string" ? o.summary : "";
  const bullets = Array.isArray(o.bullets) ? o.bullets.filter((x) => typeof x === "string") : [];
  const skills = Array.isArray(o.skills) ? o.skills.filter((x) => typeof x === "string") : undefined;
  return { summary, bullets, ...(skills?.length ? { skills } : {}) };
}
