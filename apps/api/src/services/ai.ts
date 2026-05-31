import type { GenerateRequest, ResumeArtifact } from "@app/shared";
import { extractKeywords, keywordCoverageScore } from "./keyword-score.js";

export type AtsScoreInput = { jobDescription: string; resumeText: string };

export type AiClient = {
  generateResume(input: GenerateRequest): Promise<ResumeArtifact>;
  generateCoverLetter(input: GenerateRequest): Promise<string>;
  scoreAts(input: AtsScoreInput): Promise<{
    score: number;
    strengths: string[];
    gaps: string[];
    suggestedEdits: string[];
  }>;
};

function mockClient(): AiClient {
  return {
    async generateResume(input) {
      const keywords = extractKeywords(input.jobDescription);
      const bullets = [
        `Aligned experience to role needs: ${keywords.slice(0, 6).join(", ") || "core requirements"}.`,
        "Rewrote impact bullets using action verbs, measurable outcomes, and role-specific language.",
        "Highlighted projects and tools most relevant to the job description."
      ];

      return {
        summary:
          "Results-driven candidate tailoring experience to the target role with clear impact, relevant tools, and keyword-aligned achievements.",
        bullets,
        skills: keywords.slice(0, 10)
      };
    },
    async generateCoverLetter(input) {
      const keywords = extractKeywords(input.jobDescription);
      const top = keywords.slice(0, 6).join(", ");
      return [
        "Dear Hiring Manager,",
        "",
        "I’m excited to apply for this role. Based on your job description, I’m a strong fit because my experience maps closely to the skills and responsibilities you’re looking for.",
        "",
        top
          ? `In particular, I bring hands-on experience with ${top}, and I’ve delivered measurable outcomes in similar environments.`
          : "I’ve delivered measurable outcomes in similar environments and I’m confident I can contribute quickly.",
        "",
        "I’d welcome the chance to share how I can help your team. Thank you for your time and consideration.",
        "",
        "Sincerely,",
        "Your Name"
      ].join("\n");
    },
    async scoreAts({ jobDescription, resumeText }) {
      const keywords = extractKeywords(jobDescription);
      const score = keywordCoverageScore(keywords, resumeText);
      const gaps = keywords.filter((k) => !resumeText.toLowerCase().includes(k)).slice(0, 8);
      return {
        score,
        strengths: score >= 70 ? ["Good keyword alignment", "Clear, scannable content"] : ["Clear, scannable content"],
        gaps: gaps.length ? gaps.map((g) => `Missing keyword: ${g}`) : ["No major keyword gaps detected"],
        suggestedEdits: gaps.length
          ? gaps.map((g) => `Add a bullet that naturally includes “${g}” with an outcome/metric.`)
          : ["Consider adding more quantified impact (%, $, time saved) where possible."]
      };
    }
  };
}

export async function createAiClient(): Promise<AiClient> {
  const provider = process.env.AI_PROVIDER ?? "mock";

  if (provider === "gemini") {
    // Lazy-import so the module is only loaded when GEMINI_API_KEY is set.
    const { createGeminiClient } = await import("./gemini-client.js");
    return createGeminiClient();
  }

  // v1: mock (tests + local dev + default)
  return mockClient();
}

