import { beforeEach, describe, expect, it, vi } from "vitest";

type TestUser = {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
};

type TestSession = {
  id: string;
  userId: string;
  tokenHash: string;
  userAgent?: string;
  createdAt: Date;
  expiresAt: Date;
};

type TestResume = {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  jobDescription: string;
  experience: string;
  resumeJson: unknown;
  coverLetter: string;
  atsScore: number | null;
  atsFeedback: unknown;
};

const db = vi.hoisted(() => {
  const users = new Map<string, TestUser>();
  const sessions = new Map<string, TestSession>();
  const resumes = new Map<string, TestResume>();
  let userSeq = 0;
  let sessionSeq = 0;
  let resumeSeq = 0;

  function reset() {
    users.clear();
    sessions.clear();
    resumes.clear();
    userSeq = 0;
    sessionSeq = 0;
    resumeSeq = 0;
  }

  const prisma = {
    user: {
      findUnique: vi.fn(async ({ where }: { where: { email: string } }) => {
        return users.get(where.email) ?? null;
      }),
      create: vi.fn(async ({ data }: { data: { email: string; passwordHash: string } }) => {
        const user: TestUser = {
          id: `user_${++userSeq}`,
          email: data.email,
          passwordHash: data.passwordHash,
          createdAt: new Date()
        };
        users.set(user.email, user);
        return user;
      })
    },
    session: {
      create: vi.fn(
        async ({
          data
        }: {
          data: {
            userId: string;
            tokenHash: string;
            userAgent?: string;
            expiresAt: Date;
          };
        }) => {
          const session: TestSession = {
            id: `session_${++sessionSeq}`,
            userId: data.userId,
            tokenHash: data.tokenHash,
            userAgent: data.userAgent,
            createdAt: new Date(),
            expiresAt: data.expiresAt
          };
          sessions.set(session.tokenHash, session);
          return session;
        }
      ),
      findUnique: vi.fn(
        async ({
          where
        }: {
          where: { tokenHash: string };
          include?: { User?: boolean };
        }) => {
          const session = sessions.get(where.tokenHash);
          if (!session) return null;
          const user = [...users.values()].find((u) => u.id === session.userId);
          if (!user) return null;
          return { ...session, User: user };
        }
      ),
      deleteMany: vi.fn(async ({ where }: { where: { tokenHash: string } }) => {
        const deleted = sessions.delete(where.tokenHash) ? 1 : 0;
        return { count: deleted };
      }),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const session = [...sessions.values()].find((s) => s.id === where.id);
        if (session) sessions.delete(session.tokenHash);
        return session ?? null;
      })
    },
    resume: {
      findMany: vi.fn(
        async ({
          where
        }: {
          where: { userId: string };
          orderBy?: { createdAt: "desc" };
          take?: number;
        }) => {
          return [...resumes.values()]
            .filter((resume) => resume.userId === where.userId)
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .slice(0, 25);
        }
      ),
      create: vi.fn(
        async ({
          data
        }: {
          data: {
            userId: string;
            jobDescription: string;
            experience: string;
            resumeJson: unknown;
            coverLetter: string;
            atsScore: number | null;
            atsFeedback?: unknown;
          };
        }) => {
          const resume: TestResume = {
            id: `resume_${++resumeSeq}`,
            userId: data.userId,
            createdAt: new Date(Date.now() + resumeSeq),
            updatedAt: new Date(),
            jobDescription: data.jobDescription,
            experience: data.experience,
            resumeJson: data.resumeJson,
            coverLetter: data.coverLetter,
            atsScore: data.atsScore,
            atsFeedback: data.atsFeedback
          };
          resumes.set(resume.id, resume);
          return resume;
        }
      ),
      findFirst: vi.fn(
        async ({ where }: { where: { id: string; userId: string } }) => {
          const resume = resumes.get(where.id);
          if (!resume || resume.userId !== where.userId) return null;
          return resume;
        }
      )
    }
  };

  function $transaction<T>(fn: (tx: typeof prisma) => Promise<T>): Promise<T> {
    return fn(prisma);
  }

  return { reset, prisma: { ...prisma, $transaction }, resumes };
});

vi.mock("./db.js", () => ({ prisma: db.prisma }));

import { createApp } from "./app.js";

type TestApp = ReturnType<typeof createApp>;

async function withServer<T>(app: TestApp, fn: (baseUrl: string) => Promise<T>) {
  const server = app.listen(0);
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No address");
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    return await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

async function requestJson(
  app: TestApp,
  path: string,
  options: {
    method?: string;
    cookie?: string;
    body?: unknown;
  } = {}
) {
  return withServer(app, async (baseUrl) => {
    const headers = new Headers();
    if (options.body !== undefined) headers.set("content-type", "application/json");
    if (options.cookie) headers.set("cookie", options.cookie);

    const res = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? (options.body === undefined ? "GET" : "POST"),
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    const json = (await res.json()) as unknown;
    return {
      status: res.status,
      json,
      cookie: res.headers.get("set-cookie")?.split(";")[0] ?? null
    };
  });
}

async function signUp(app: TestApp) {
  const res = await requestJson(app, "/v1/auth/signup", {
    body: { email: "person@example.com", password: "password123" }
  });
  if (!res.cookie) throw new Error("Expected session cookie");
  return res.cookie;
}

describe("API", () => {
  beforeEach(() => {
    db.reset();
  });

  it("signs up and resolves the current session", async () => {
    const app = createApp();
    const cookie = await signUp(app);

    const me = await requestJson(app, "/v1/auth/me", { cookie });
    expect(me.status).toBe(200);
    expect(me.json).toMatchObject({
      user: { id: "user_1", email: "person@example.com" }
    });
  });

  it("rejects persistence routes without a session", async () => {
    const app = createApp();
    const { status } = await requestJson(app, "/v1/resumes");
    expect(status).toBe(401);
  });

  it("generates a resume for an authenticated user", async () => {
    const app = createApp();
    const cookie = await signUp(app);
    const { status, json } = await requestJson(app, "/v1/resume/generate", {
      cookie,
      body: {
        jobDescription:
          "We need a Next.js developer with React, Node, and API experience. Build UI and integrate services.",
        experience:
          "Built full-stack apps with Next.js, React, Node/Express. Shipped features and improved performance.",
        tone: "professional"
      }
    });

    expect(status).toBe(200);
    expect(json).toMatchObject({
      resume: {
        summary: expect.any(String),
        bullets: expect.any(Array)
      }
    });
  });

  it("scores ATS for an authenticated user", async () => {
    const app = createApp();
    const cookie = await signUp(app);
    const { status, json } = await requestJson(app, "/v1/ats/score", {
      cookie,
      body: {
        jobDescription:
          "Looking for React Next.js engineer with TypeScript and Node experience.",
        resumeText:
          "React developer with Next.js and TypeScript experience building web apps."
      }
    });

    expect(status).toBe(200);
    expect(json).toMatchObject({
      score: expect.any(Number)
    });
  });

  it("persists an ATS score of zero", async () => {
    const app = createApp();
    const cookie = await signUp(app);
    const { status, json } = await requestJson(app, "/v1/resumes", {
      cookie,
      body: {
        jobDescription:
          "Looking for Kotlin Android GraphQL payments observability leadership ownership.",
        experience: "Imported from PDF: resume.pdf (200 chars extracted) used as base.",
        resume: {
          summary: "A tailored summary.",
          bullets: ["A tailored bullet."],
          skills: ["React"]
        },
        coverLetter:
          "Dear Hiring Manager, this cover letter is long enough to pass validation.",
        atsScore: 0,
        atsFeedback: {
          score: 0,
          strengths: [],
          gaps: ["Missing keyword: kotlin"],
          suggestedEdits: ["Add Kotlin experience if accurate."]
        }
      }
    });

    expect(status).toBe(201);
    expect(json).toMatchObject({ id: "resume_1" });
    expect([...db.resumes.values()][0]?.atsScore).toBe(0);
  });

  it("rejects ATS PDF score when missing file", async () => {
    const app = createApp();
    const cookie = await signUp(app);
    const { status } = await requestJson(app, "/v1/ats/score-pdf", {
      cookie,
      body: {
        jobDescription:
          "Looking for a React Next.js engineer with TypeScript and Node experience."
      }
    });
    expect(status).toBe(400);
  });

  it("clears the session on signout", async () => {
    const app = createApp();
    const cookie = await signUp(app);

    const signout = await requestJson(app, "/v1/auth/signout", {
      method: "POST",
      cookie
    });
    expect(signout.status).toBe(200);

    const me = await requestJson(app, "/v1/auth/me", { cookie });
    expect(me.status).toBe(401);
  });
});
