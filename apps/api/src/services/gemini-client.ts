import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  GenerateCoverLetterResponseSchema,
  ResumeArtifactSchema,
  AtsScoreResponseSchema
} from "@app/shared";
import type { AiClient, AtsScoreInput } from "./ai.js";
import type { GenerateRequest, ResumeArtifact } from "@app/shared";

function getKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  return key;
}

const MODEL = "gemini-2.5-flash-lite";

const RESUME_PROMPT = `You are an expert resume tailor. Given a job description and a candidate's experience (extracted from a PDF), produce a tailored resume artifact.

IMPORTANT — The candidate's experience text was extracted from a PDF and may contain:
- Headers, footers, page numbers, or section dividers — IGNORE them.
- Garbled text from multi-column layouts — use context to reconstruct.
- Line-break artifacts mid-word — join broken words (e.g. "develop-\\nment" → "development").

The input includes a "tone" field: "professional", "confident", or "friendly". Match that tone throughout.

Rules:
1. PRESERVE the candidate's name from their experience text and include it in the summary.
2. Summary must be 2-3 sentences, written in the specified tone, tailored to the job. Name should appear naturally: "Jane is a Senior Engineer with 6 years of experience..."
3. Bullets must be 4-6 items. Use action verbs (delivered, led, built, optimized) and measurable outcomes (% gains, $ impact, time saved). Reference keywords from the job description.
4. Prioritize experience MOST relevant to the job description. Drop irrelevant roles or generic filler.
5. Skills must be a list of relevant technologies and competencies mentioned in BOTH the job description and the candidate's background.

EXAMPLE transformation:
- BEFORE: "Responsible for the development of web applications using React."
- AFTER: "Architected and shipped 12+ React-based micro-frontends, reducing page load time by 40% and serving 50k daily active users."

Respond with ONLY valid JSON matching this schema:
{
  "summary": "string",
  "bullets": ["string", "string", ...],
  "skills": ["string", "string", ...]
}`;

const COVER_LETTER_PROMPT = `You are an expert cover letter writer. Given a job description and a candidate's experience, write a cover letter in the specified tone.

The input includes a "tone" field: "professional", "confident", or "friendly". Match that tone throughout.

Rules:
- Start with "Dear Hiring Manager,"
- Extract the candidate's FULL NAME from their experience text (usually at the top). Use it in the signature: "Sincerely,\nFull Name". NEVER use "Your Name" — if you genuinely cannot find a name, use "[Candidate Name]".
- Structure: 3-4 paragraphs.
  - Paragraph 1: Hook — role you're applying for, why you're excited, and your top qualification at a glance.
  - Paragraph 2: Your fit — reference 2-3 specific qualifications FROM THE JOB DESCRIPTION and how your background maps to them.
  - Paragraph 3: Evidence — mention 1 specific project, metric, or achievement from the candidate's experience that demonstrates impact.
  - Paragraph 4 (optional): Closing — brief, confident, forward-looking.
- Reference concrete tools, technologies, or metrics from the resume. AVOID generic filler like "I'm a great fit" without evidence.

Respond with ONLY valid JSON matching this schema:
{
  "coverLetter": "string"
}`;

const ATS_PROMPT = `You are an expert ATS (Applicant Tracking System) evaluator. Given a job description and a resume text, score the match and provide actionable feedback.

Scoring rubric (0-100):
- Keyword coverage (40%): Are critical hard skills, tools, and technologies from the JD present in the resume?
- Contextual relevance (30%): Is the experience at the right level (seniority, domain, responsibility)?
- Role fit (30%): Does the resume demonstrate the core competencies the role requires?

Be critical. A score of 80+ means the resume is a strong match. 60-79 means decent but has clear gaps. Below 60 means significant mismatch.

Rules:
- REQUIRED/MUST-HAVE qualifications missing = a gap. NICE-TO-HAVE/preferred qualifications missing = note it but de-emphasize.
- Strengths: highlight specific strong keyword alignment, relevant experience depth, quantifiable impact.
- Gaps: identify missing skills, insufficient seniority signals, or lack of domain experience.
- Suggested edits: be concrete — include exact phrases or keywords to add, not vague advice.

Respond with ONLY valid JSON matching this schema:
{
  "score": number,
  "strengths": ["string", ...],
  "gaps": ["string", ...],
  "suggestedEdits": ["string", ...]
}`;

function buildClient() {
  const genAI = new GoogleGenerativeAI(getKey());
  return genAI.getGenerativeModel({
    model: MODEL,
    generationConfig: {
      temperature: 0.3,
      topP: 0.95,
      responseMimeType: "application/json"
    }
  });
}

async function generateJson<T>(
  prompt: string,
  input: string,
  attempt = 1
): Promise<T> {
  const MAX_ATTEMPTS = 3;
  const model = buildClient();
  try {
    const result = await model.generateContent(prompt + "\n\n" + input);
    const text = result.response.text().trim();
    if (!text) {
      throw Object.assign(new Error("Gemini returned an empty response"), { statusCode: 502 });
    }
    return JSON.parse(text) as T;
  } catch (e) {
    if (typeof e === "object" && e !== null && "status" in e) {
      const status = (e as { status: number }).status;
      if (status === 429 && attempt < MAX_ATTEMPTS) {
        const message = e instanceof Error ? e.message : "";
        const retryMatch = message.match(/retry in ([\d.]+)s/);
        const retrySeconds = retryMatch ? parseFloat(retryMatch[1]) : Math.pow(2, attempt);
        const delayMs = Math.min(retrySeconds, 15) * 1000 + Math.random() * 2000;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return generateJson<T>(prompt, input, attempt + 1);
      }
      if (status === 429) {
        throw Object.assign(
          new Error("Gemini API quota exhausted after multiple retries. The free tier daily limit (250 req/day) may have been reached. Try again tomorrow or upgrade your plan."),
          { statusCode: 429 }
        );
      }
      if (status === 403) {
        throw Object.assign(
          new Error("Gemini API access denied (403). Check your API key or enable billing."),
          { statusCode: 403 }
        );
      }
    }
    if (e instanceof SyntaxError) {
      throw Object.assign(
        new Error("Gemini returned invalid JSON. The model may have been interrupted."),
        { statusCode: 502 }
      );
    }
    throw e;
  }
}

export function createGeminiClient(): AiClient {
  return {
    async generateResume(input: GenerateRequest): Promise<ResumeArtifact> {
      const payload = JSON.stringify({
        jobDescription: input.jobDescription,
        experience: input.experience,
        tone: input.tone
      });
      const raw = await generateJson<ResumeArtifact>(RESUME_PROMPT, payload);
      const parsed = ResumeArtifactSchema.parse(raw);
      return parsed;
    },

    async generateCoverLetter(input: GenerateRequest): Promise<string> {
      const payload = JSON.stringify({
        jobDescription: input.jobDescription,
        experience: input.experience,
        tone: input.tone
      });
      const raw = await generateJson<{ coverLetter: string }>(COVER_LETTER_PROMPT, payload);
      const parsed = GenerateCoverLetterResponseSchema.parse(raw);
      return parsed.coverLetter;
    },

    async scoreAts(input: AtsScoreInput) {
      const payload = JSON.stringify({
        jobDescription: input.jobDescription,
        resumeText: input.resumeText
      });
      const raw = await generateJson<{
        score: number;
        strengths: string[];
        gaps: string[];
        suggestedEdits: string[];
      }>(ATS_PROMPT, payload);
      const parsed = AtsScoreResponseSchema.parse(raw);
      return parsed;
    }
  };
}
