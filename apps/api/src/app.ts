import cors from "cors";
import express from "express";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { z } from "zod";
import {
  AtsScoreResponseSchema,
  GenerateCoverLetterResponseSchema,
  GenerateRequestSchema,
  ResumeArtifactSchema,
  GenerateResumeResponseSchema
} from "@app/shared";
import { createAiClient } from "./services/ai.js";
import { extractKeywords, keywordCoverageScore } from "./services/keyword-score.js";
import { prisma } from "./db.js";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import multer from "multer";
import { PDFExtract } from "pdf.js-extract";
import { clearSession, createSession, getSessionUser, requireAuth } from "./auth.js";

type AsyncRoute = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

function asyncHandler(fn: AsyncRoute): RequestHandler {
  return (req, res, next) => {
    void fn(req, res, next).catch(next);
  };
}

function requireUser(req: Request) {
  if (!req.user) throw Object.assign(new Error("Authentication required"), { statusCode: 401 });
  return req.user;
}

function zodErrorMessage(result: any): string {
  const fieldErrors: Record<string, string[] | undefined> = result.error.flatten().fieldErrors;
  const firstKey = Object.keys(fieldErrors)[0];
  if (firstKey && fieldErrors[firstKey]?.length) {
    return fieldErrors[firstKey]![0];
  }
  return result.error.issues[0]?.message ?? "Validation failed";
}

function formatZodError(error: unknown): string {
  if (error instanceof z.ZodError) {
    const fieldErrors: Record<string, string[] | undefined> = error.flatten().fieldErrors;
    const firstKey = Object.keys(fieldErrors)[0];
    if (firstKey && fieldErrors[firstKey]?.length) {
      return fieldErrors[firstKey]![0];
    }
    return error.issues[0]?.message ?? "Validation failed";
  }
  return "Validation failed";
}

const MAX_JD_LENGTH = 50_000;
const MAX_EXPERIENCE_LENGTH = 50_000;
const MAX_RESUME_TEXT_LENGTH = 50_000;
const MAX_COVER_LETTER_LENGTH = 10_000;

async function extractResumeTextFromPdf(buffer: Buffer) {
  if (buffer.subarray(0, 4).toString("utf8") !== "%PDF") {
    throw Object.assign(new Error("resumePdf must be a valid PDF"), { statusCode: 400 });
  }

  const pdfExtract = new PDFExtract();
  let data;
  try {
    data = await pdfExtract.extractBuffer(buffer, {});
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    if (msg.includes("password")) {
      throw Object.assign(
        new Error("This PDF is password protected. Please remove the password and upload again."),
        { statusCode: 400 }
      );
    }
    throw Object.assign(
      new Error("Could not read this PDF — the file may be corrupted. Try re-saving from your word processor."),
      { statusCode: 400 }
    );
  }
  const contentItems = (data.pages ?? []).flatMap((p) => p.content ?? []);
  if (contentItems.length === 0) {
    throw Object.assign(
      new Error("This PDF appears to contain no extractable text — it may be a scanned image. Upload a text-based PDF."),
      { statusCode: 400 }
    );
  }
  return contentItems
    .map((c) => c.str ?? "")
    .join("\n")
    .trim();
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resumeArtifactToText(resume: z.infer<typeof ResumeArtifactSchema>) {
  return [
    resume.summary,
    ...resume.bullets,
    ...(resume.skills ?? [])
  ].join("\n");
}

export function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.use(
    cors({
      credentials: true,
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error("CORS origin not allowed"));
      }
    })
  );
  app.use(express.json({ limit: "2mb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/v1/resume/generate", requireAuth, asyncHandler(async (req, res) => {
    const parsed = GenerateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: zodErrorMessage(parsed) });
    }

    const ai = await createAiClient();
    const resume = await ai.generateResume(parsed.data);
    const parsedResponse = GenerateResumeResponseSchema.safeParse({ resume });
    if (!parsedResponse.success) {
      return res.status(502).json({ error: "The AI returned an incomplete response. Please try again." });
    }
    res.json(parsedResponse.data);
  }));

  app.post("/v1/cover-letter/generate", requireAuth, asyncHandler(async (req, res) => {
    const parsed = GenerateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: zodErrorMessage(parsed) });
    }

    const ai = await createAiClient();
    const coverLetter = await ai.generateCoverLetter(parsed.data);
    const parsedResponse = GenerateCoverLetterResponseSchema.safeParse({ coverLetter });
    if (!parsedResponse.success) {
      return res.status(502).json({ error: "The AI returned an incomplete response. Please try again." });
    }
    res.json(parsedResponse.data);
  }));

  app.post("/v1/ats/score", requireAuth, asyncHandler(async (req, res) => {
    const BodySchema = z.object({
      jobDescription: z.string().min(20).max(MAX_JD_LENGTH),
      resumeText: z.string().min(20).max(MAX_RESUME_TEXT_LENGTH)
    });
    const parsed = BodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: zodErrorMessage(parsed) });
    }

    const ai = await createAiClient();
    const result = await ai.scoreAts(parsed.data);
    const parsedResponse = AtsScoreResponseSchema.safeParse(result);
    if (!parsedResponse.success) {
      return res.status(502).json({ error: "The AI returned an incomplete response. Please try again." });
    }
    res.json(parsedResponse.data);
  }));

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 1, fieldSize: MAX_JD_LENGTH },
    fileFilter: (_req, file, cb) => {
      if (file.mimetype !== "application/pdf") {
        cb(Object.assign(new Error("Only PDF files are allowed"), { statusCode: 400 }));
        return;
      }
      cb(null, true);
    }
  });

  app.post("/v1/ats/score-pdf", requireAuth, upload.single("resumePdf"), asyncHandler(async (req, res) => {
    const jobDescription = String(req.body?.jobDescription ?? "");
    if (jobDescription.trim().length < 20) {
      return res.status(400).json({ error: "Job description must be at least 20 characters." });
    }
    if (jobDescription.length > MAX_JD_LENGTH) {
      return res.status(400).json({ error: `Job description must be at most ${MAX_JD_LENGTH.toLocaleString()} characters.` });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Missing resumePdf file." });
    }

    const resumeText = await extractResumeTextFromPdf(req.file.buffer);
    if (resumeText.length < 20) {
      return res.status(400).json({ error: "Could not extract enough text from the PDF. Upload a resume with more text content." });
    }

    const ai = await createAiClient();
    const result = await ai.scoreAts({ jobDescription, resumeText });
    const parsedResponse = AtsScoreResponseSchema.safeParse(result);
    if (!parsedResponse.success) {
      return res.status(502).json({ error: "The AI returned an incomplete response. Please try again." });
    }
    res.json({ ...parsedResponse.data, extractedChars: resumeText.length });
  }));

  app.post("/v1/builder/generate-pdf", requireAuth, upload.single("resumePdf"), asyncHandler(async (req, res) => {
    const jobDescription = String(req.body?.jobDescription ?? "").trim();
    if (jobDescription.length < 20) {
      return res.status(400).json({ error: "Job description must be at least 20 characters." });
    }
    if (jobDescription.length > MAX_JD_LENGTH) {
      return res.status(400).json({ error: `Job description must be at most ${MAX_JD_LENGTH.toLocaleString()} characters.` });
    }
    if (!req.file) return res.status(400).json({ error: "Missing resumePdf file." });

    const resumeText = await extractResumeTextFromPdf(req.file.buffer);
    if (resumeText.length < 20) {
      return res.status(400).json({ error: "Could not extract enough text from the PDF. Upload a resume with more text content." });
    }

    const ai = await createAiClient();
    const resume = await ai.generateResume({ jobDescription, experience: resumeText, tone: "professional" });
    const parsedResumeResult = GenerateResumeResponseSchema.safeParse({ resume });
    if (!parsedResumeResult.success) {
      return res.status(502).json({ error: "The AI returned an incomplete resume. Please try again." });
    }
    const parsedResume = parsedResumeResult.data.resume;

    await sleep(350);
    const coverLetter = await ai.generateCoverLetter({ jobDescription, experience: resumeText, tone: "professional" });
    const parsedLetterResult = GenerateCoverLetterResponseSchema.safeParse({ coverLetter });
    if (!parsedLetterResult.success) {
      return res.status(502).json({ error: "The AI returned an incomplete cover letter. Please try again." });
    }
    const parsedCoverLetter = parsedLetterResult.data.coverLetter;

    if (parsedCoverLetter.length === 0) {
      return res.status(502).json({ error: "The AI returned an empty cover letter. Please try again." });
    }

    await sleep(350);
    const tailoredResumeText = resumeArtifactToText(parsedResume);
    const ats = await ai.scoreAts({ jobDescription, resumeText: tailoredResumeText });
    const parsedAtsResult = AtsScoreResponseSchema.safeParse(ats);
    if (!parsedAtsResult.success) {
      return res.status(502).json({ error: "The AI returned an incomplete ATS score. Please try again." });
    }

    const originalKeywordScore = keywordCoverageScore(extractKeywords(jobDescription), resumeText);

    res.json({
      resume: parsedResume,
      coverLetter: parsedCoverLetter,
      ats: parsedAtsResult.data,
      originalKeywordScore,
      extractedText: resumeText,
      extractedChars: resumeText.length
    });
  }));

  app.post("/v1/auth/signup", asyncHandler(async (req, res) => {
    const BodySchema = z.object({
      email: z.string().trim().email().max(254),
      password: z.string().min(8).max(72)
    });
    const parsed = BodySchema.safeParse(req.body);
    if (!parsed.success) {
      const msg = zodErrorMessage(parsed);
      return res.status(400).json({ error: msg });
    }

    const lowerEmail = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: lowerEmail } });
    if (existing) return res.status(409).json({ error: "An account with this email already exists. Try signing in instead." });

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    try {
      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email: lowerEmail, passwordHash }
        });
        await tx.session.create({
          data: {
            userId: user.id,
            tokenHash: "",
            expiresAt: new Date()
          }
        });
        return user;
      });

      await prisma.session.deleteMany({ where: { userId: result.id, tokenHash: "" } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        return res.status(409).json({ error: "An account with this email already exists." });
      }
      throw e;
    }

    const user = await prisma.user.findUnique({ where: { email: lowerEmail } });
    if (!user) return res.status(500).json({ error: "Account creation failed. Please try again." });

    const token = await createSession(res, user.id, req.header("user-agent") ?? undefined);

    res.status(201).json({ user: { id: user.id, email: user.email }, token });
  }));

  app.post("/v1/auth/signin", asyncHandler(async (req, res) => {
    const BodySchema = z.object({
      email: z.string().trim().email().max(254),
      password: z.string().min(1).max(72)
    });
    const parsed = BodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: zodErrorMessage(parsed) });
    }

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    if (!user) return res.status(401).json({ error: "Invalid email or password." });

    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid email or password." });

    const token = await createSession(res, user.id, req.header("user-agent") ?? undefined);

    res.json({ user: { id: user.id, email: user.email }, token });
  }));

  app.get("/v1/auth/me", asyncHandler(async (req, res) => {
    const user = await getSessionUser(req);
    if (!user) return res.status(401).json({ error: "Authentication required." });
    res.json({ user });
  }));

  app.post("/v1/auth/signout", asyncHandler(async (req, res) => {
    await clearSession(req, res);
    res.json({ ok: true });
  }));

  app.get("/v1/resumes", requireAuth, asyncHandler(async (req, res) => {
    const userId = requireUser(req).id;

    const items = await prisma.resume.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 25
    });
    res.json({ items });
  }));

  app.post("/v1/resumes", requireAuth, asyncHandler(async (req, res) => {
    const userId = requireUser(req).id;

    const BodySchema = z.object({
      jobDescription: z.string().min(20).max(MAX_JD_LENGTH),
      experience: z.string().min(20).max(MAX_EXPERIENCE_LENGTH),
      resume: ResumeArtifactSchema,
      coverLetter: z.string().min(20).max(MAX_COVER_LETTER_LENGTH),
      atsScore: z.number().min(0).max(100).optional(),
      atsFeedback: AtsScoreResponseSchema.nullish()
    });
    const parsed = BodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: zodErrorMessage(parsed) });
    }

    const created = await prisma.resume.create({
      data: {
        userId,
        jobDescription: parsed.data.jobDescription,
        experience: parsed.data.experience,
        resumeJson: parsed.data.resume as Prisma.InputJsonValue,
        coverLetter: parsed.data.coverLetter,
        atsScore: parsed.data.atsScore == null ? null : Math.round(parsed.data.atsScore),
        atsFeedback:
          parsed.data.atsFeedback === undefined
            ? undefined
            : parsed.data.atsFeedback === null
              ? Prisma.JsonNull
              : (parsed.data.atsFeedback as Prisma.InputJsonValue)
      }
    });

    res.status(201).json({ id: created.id });
  }));

  app.get("/v1/resumes/:id", requireAuth, asyncHandler(async (req, res) => {
    const userId = requireUser(req).id;

    const id = req.params.id;
    if (!id) return res.status(400).json({ error: "Missing resume ID." });

    const row = await prisma.resume.findFirst({
      where: { id, userId }
    });
    if (!row) return res.status(404).json({ error: "Resume not found." });

    res.json({
      id: row.id,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      jobDescription: row.jobDescription,
      experience: row.experience,
      resumeJson: row.resumeJson,
      coverLetter: row.coverLetter,
      atsScore: row.atsScore,
      atsFeedback: row.atsFeedback
    });
  }));

  app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(error);

    if (error instanceof SyntaxError && "body" in error) {
      return res.status(400).json({ error: "Invalid JSON in request body." });
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "resumePdf must be 10 MB or smaller." });
      }
      if (error.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({ error: "Only one PDF file is allowed per request." });
      }
      return res.status(400).json({ error: error.message });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return res.status(409).json({ error: "A record with this information already exists." });
      }
      if (error.code === "P2025") {
        return res.status(404).json({ error: "The requested record was not found." });
      }
    }
    if (error instanceof Prisma.PrismaClientInitializationError) {
      return res.status(503).json({ error: "The database is currently unavailable. Please try again later." });
    }
    if (error instanceof Prisma.PrismaClientValidationError) {
      return res.status(400).json({ error: "Invalid data provided." });
    }

    const statusCode =
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      typeof (error as Record<string, unknown>).statusCode === "number"
        ? (error as Record<string, number>).statusCode
        : 500;
    const message = error instanceof Error ? error.message : "Internal server error.";
    res.status(statusCode).json({ error: statusCode >= 500 ? "An unexpected error occurred. Please try again later." : message });
  });

  return app;
}
