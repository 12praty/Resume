import { z } from "zod";

export const GenerateRequestSchema = z.object({
  jobDescription: z.string().min(20),
  experience: z.string().min(20),
  tone: z.enum(["professional", "confident", "friendly"]).default("professional")
});

export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

export const ResumeArtifactSchema = z.object({
  summary: z.string(),
  bullets: z.array(z.string()).min(1),
  skills: z.array(z.string()).optional()
});

export type ResumeArtifact = z.infer<typeof ResumeArtifactSchema>;

export const GenerateResumeResponseSchema = z.object({
  resume: ResumeArtifactSchema
});

export type GenerateResumeResponse = z.infer<typeof GenerateResumeResponseSchema>;

export const GenerateCoverLetterResponseSchema = z.object({
  coverLetter: z.string().min(1)
});

export type GenerateCoverLetterResponse = z.infer<typeof GenerateCoverLetterResponseSchema>;

export const AtsScoreResponseSchema = z.object({
  score: z.number().min(0).max(100),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  suggestedEdits: z.array(z.string())
});

export type AtsScoreResponse = z.infer<typeof AtsScoreResponseSchema>;
