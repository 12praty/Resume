# Resume & Cover Letter Builder — Full Codebase Interview Guide

**Repository root:** `Resume/` (monorepo)  
**Hand-authored source this guide is based on:** root configs, `apps/web/src/**`, `apps/web` configs, `apps/api/src/**`, `apps/api/prisma/**`, `packages/shared/src/**`, env examples, READMEs.  
**Generated / install artifacts (do not treat as “your code” in interviews):** `node_modules/`, `apps/web/.next/`, `apps/api/dist/`, `coverage/`, lockfile is machine-generated but committed for reproducible installs.

---

## Table of contents

1. [Part 1 — Full project architecture](#part-1--full-project-architecture)  
2. [Part 2 — Frontend complete breakdown](#part-2--frontend-complete-breakdown)  
3. [Part 3 — Backend complete breakdown](#part-3--backend-complete-breakdown)  
4. [Part 4 — Full data flow scenarios](#part-4--full-data-flow-scenarios)  
5. [Part 5 — Core concepts from zero (using this repo)](#part-5--core-concepts-from-zero-using-this-repo)  
6. [Part 6 — Commands and setup](#part-6--commands-and-setup)  
7. [Part 7 — Interview mode (Q&A)](#part-7--interview-mode-qa)  
8. [Part 8 — Explain like I built it (spoken script)](#part-8--explain-like-i-built-it-spoken-script)  

---

# Part 1 — Full project architecture

## Big picture (one sentence)

**Next.js** (`apps/web`) is the storefront users see in the browser. **Express** (`apps/api`) is the kitchen: it accepts HTTP requests, talks to **PostgreSQL via Prisma**, and runs “AI” logic that is currently a **mock** (rule-based text), not a real LLM.

**Analogy:** The web app is a **restaurant menu + ordering tablet**. The API is the **kitchen + recipe book**. The database is the **filing cabinet** of past orders (users and saved resumes — though the UI in v1 does not call the save endpoints).

## Monorepo layout (why folders look like this)

| Location | Role |
|----------|------|
| `package.json` (root) | **npm workspaces** parent: declares `apps/*` and `packages/*` as child packages. |
| `apps/web` | Package name `@app/web` — Next.js frontend. |
| `apps/api` | Package name `@app/api` — Express backend. |
| `packages/shared` | Package name `@app/shared` — **Zod schemas + TypeScript types** shared with the API only in this version. |

**Why:** One git repo, one `npm install` at the root, shared types between services without copy-paste. **Tradeoff:** Slightly more setup for beginners; **benefit:** API request/response shapes stay consistent.

**Important:** In *this* repo, **`@app/shared` is imported by `apps/api` only**, not by `apps/web`. The web app duplicates small TypeScript `type` aliases inline (e.g. `ResumeArtifact` on the builder page). That is a deliberate shortcut for v1; you could import shared types into Next.js later.

## How frontend and backend communicate **in this project**

1. Browser loads Next.js pages from **port 3000** (default `next dev`).  
2. Client components call **`fetch()`** to **`API_BASE`**, which is `process.env.NEXT_PUBLIC_API_BASE` or falls back to `http://localhost:4000`.  
3. Express listens on **`PORT`** from env, default **4000** in `server.ts`.  
4. JSON bodies use `Content-Type: application/json`. The builder’s main generate call uses **`multipart/form-data`** (because of PDF upload).  
5. Some calls add header **`x-user-id`** — used by **`/v1/resumes`** routes on the server; the builder’s **`/v1/builder/generate-pdf`** route **does not read this header** (frontend still sends it — useful to say in an interview: “stub for future per-user auditing / billing”).

**There is no JWT and no cookie session in this codebase.** After sign-in/sign-up, the browser stores **`userId` in `localStorage`** under key `rcb_user_id`. That is **not** production-grade security (any script on the page could read it; IDs can be guessed if predictable — here they are **cuid**s from Prisma, better than integers, still not a session token).

## What happens when the user opens the app

1. User visits `http://localhost:3000/`.  
2. **Next.js App Router** serves the route `/` from `apps/web/src/app/page.tsx`.  
3. `apps/web/src/app/layout.tsx` wraps every page: fonts, global CSS, `ThemeProvider`.  
4. The landing page is mostly static links (`/builder`, `/sign-in`, `/sign-up`).

**No global React Context for auth** — only `next-themes` for dark/light mode.

## Where React “starts” **in this project**

- **Framework entry:** Next.js bootstraps the app. You do not write `ReactDOM.createRoot` yourself.  
- **Root UI shell:** `apps/web/src/app/layout.tsx` — default export `RootLayout` wraps `{children}`.  
- **Per-route UI:** files named `page.tsx` under `src/app/...` (e.g. `src/app/builder/page.tsx`).

**`"use client";`** at the top of `sign-in`, `sign-up`, `builder`, and both theme components tells Next.js: “this file uses hooks / browser APIs — ship JavaScript to the browser.” The root `layout.tsx` is a **Server Component** by default (no `"use client"`).

## Where the backend server starts

File: `apps/web/../api/src/server.ts` → **`apps/api/src/server.ts`**

Flow:

1. `dotenv.config(...)` loads **`apps/api/.env`** (path resolved relative to compiled `dist/` or source — see file).  
2. `createApp()` from `app.ts` builds the Express app with all routes.  
3. `app.listen(port)` binds to `PORT` or **4000**.

## How API calls flow **in this project** (typical JSON POST)

```
Browser (React client component)
  → fetch(API_BASE + "/v1/auth/signin", { method: "POST", body: JSON... })
    → Express route handler in app.ts
      → zod validation → prisma / bcrypt / mock AI
        → res.json(...) or res.status(...).json({ error })
```

## Environment variables — where and why

| Variable | Where read | Purpose |
|----------|------------|---------|
| `NEXT_PUBLIC_API_BASE` | `apps/web/src/app/sign-in/page.tsx`, `sign-up/page.tsx`, `builder/page.tsx` | Browser-visible API URL. **`NEXT_PUBLIC_`** prefix is Next.js convention: embed in client bundle. |
| `PORT` | `apps/api/src/server.ts` | API listen port (default 4000). |
| `DATABASE_URL` | `apps/api/prisma/schema.prisma` | PostgreSQL connection string for Prisma. |
| `CORS_ORIGIN` | `apps/api/src/app.ts` | If set, CORS allows only that origin; if unset, `cors()` uses library default (permissive in dev). |
| `NODE_ENV` | `apps/api/src/db.ts` | Prisma log level. |
| `AI_PROVIDER`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` | `apps/api/.env.example` only | **Documented for future; not read by current code.** `createAiClient()` always returns the mock. |

Example files committed for you:

- `apps/web/.env.local.example` — copy to **`.env.local`** (gitignored) for local web env.  
- `apps/api/.env.example` — copy to **`.env`** for API + Prisma.

**Never commit real `.env`** — root `.gitignore` ignores `.env` and `.env.*` (with nuance: `*.example` files are safe templates).

---

## Text flow diagram (as requested) — **Sign in → Builder generate**

**Note:** This project does **not** have separate “controller” files; **route handlers live inside `app.ts`**. Think of each `app.post(...)` as a mini-controller.

```
User
  ↓
Browser loads Next route: apps/web/src/app/sign-in/page.tsx  (Client Component)
  ↓
User types email/password (useState); submits form (onSubmit)
  ↓
postJson() in same file → fetch → http://localhost:4000/v1/auth/signin
  ↓
Express route: apps/api/src/app.ts → app.post("/v1/auth/signin", ...)
  ↓
“Controller” logic: inline in that handler (Zod parse, prisma.user.findUnique, bcrypt.compare)
  ↓
Database: PostgreSQL via Prisma (User row)
  ↓
Response: { userId } → JSON
  ↓
Frontend: localStorage.setItem("rcb_user_id", userId); router.push("/builder")
  ↓
Builder: apps/web/src/app/builder/page.tsx useEffect reads localStorage; if missing → redirect /sign-in
  ↓
User clicks Generate → fetch FormData → /v1/builder/generate-pdf
  ↓
apps/api/src/app.ts → multer (memory) → pdf.js-extract → createAiClient() mock → res.json({ resume, coverLetter, ats, ... })
  ↓
Frontend setState: setResume, setCoverLetter, setAts → React re-renders panels
```

---

## Mermaid — architecture

```mermaid
flowchart LR
  subgraph browser["Browser localhost:3000"]
    NEXT["Next.js App Router\n(src/app/*/page.tsx)"]
    LS["localStorage\nrcb_user_id"]
    NEXT --- LS
  end

  subgraph api["Express API localhost:4000"]
    APP["createApp()\n(apps/api/src/app.ts)"]
    PRISMA["Prisma Client\n(apps/api/src/db.ts)"]
    AI["createAiClient()\n(apps/api/src/services/ai.ts)\nmock v1"]
    PDF["pdf.js-extract\n+ multer"]
    APP --> PRISMA
    APP --> AI
    APP --> PDF
  end

  subgraph db["PostgreSQL"]
    PG[(User, Resume tables)]
  end

  subgraph shared["packages/shared"]
    ZOD["Zod schemas\nGenerateRequest, responses"]
  end

  NEXT -->|"fetch JSON / multipart"| APP
  APP --> ZOD
  PRISMA --> PG
```

---

# Part 2 — Frontend complete breakdown

Below: **each file that matters for the product**, what it does, who imports it, what breaks if removed, and **key code** with line-by-line explanations tied to **this** repo.

**Dependency note (`apps/web/package.json`):** `nanoid`, `picocolors`, and `source-map-js` appear in dependencies but **are not imported anywhere under `apps/web/src/`**. They are likely **leftovers from the Next.js / toolchain template** or transitive expectations — **unused in your app source**. Safe to say in interview: “I’d remove unused deps after verifying with the bundler.”

---

## `apps/web/package.json`

**What it does:** Declares the `@app/web` package: scripts and dependencies for the Next app.

**Why it exists:** npm/Node needs a manifest to install and run scripts.

**Who “imports” it:** You (developer) and npm; Next reads it when you run `next dev`.

**If removed:** The web app cannot be installed or started as a package.

**Scripts (each command explained):**

| Script | Command | What it does |
|--------|---------|--------------|
| `dev` | `cross-env NEXT_IGNORE_INCORRECT_LOCKFILE=true next dev --webpack` | **`cross-env`** sets env vars cross-platform (Windows vs Mac). **`NEXT_IGNORE_INCORRECT_LOCKFILE=true`** tells Next to not fail if lockfile mismatch. **`next dev`** starts dev server (hot reload). **`--webpack`** forces webpack bundler (explicit for this Next version). |
| `build` | same pattern + `next build --webpack` | Production build into `.next/`. |
| `start` | `next start` | Serves production build (after `build`). |
| `test` | echo placeholder | **Not used** — no web tests yet. |
| `lint` | `eslint` | Runs ESLint with `eslint.config.mjs`. |

---

## `apps/web/tsconfig.json`

**What it does:** TypeScript compiler options for the web app.

**Why:** Type-checking + editor IntelliSense; Next plugin integration.

**Key lines:**

```7:14:apps/web/tsconfig.json
    "strict": true,
    "noEmit": true,
```

- **`strict`:** catch more bugs (nulls, implicit any, etc.).  
- **`noEmit: true`:** Next’s compiler pipeline emits JS; `tsc` here is mainly for checking.

```21:23:apps/web/tsconfig.json
    "paths": {
      "@/*": ["./src/*"]
    }
```

- **`@/components/...`** imports resolve to `./src/components/...` — shorter imports.

**If removed:** Path aliases break; build may still work if you rewrite imports.

---

## `apps/web/next-env.d.ts`

**What it does:** Auto-generated TypeScript references for Next.js types.

**Why:** So `next/image`, routing types, etc. compile.

**Rule:** Comment in file says **do not edit** — Next manages it.

**If removed:** Typecheck may break until regenerated by Next.

---

## `apps/web/next.config.mjs`

**What it does:** Next.js configuration (ESM module — `.mjs`).

**Why:** Sets `turbopack.root` to this package directory so monorepo resolution behaves.

```8:11:apps/web/next.config.mjs
const nextConfig = {
  turbopack: {
    root: __dirname
  }
};
```

- **`__dirname`** computed via `import.meta.url` because ESM has no built-in `__dirname`.

**If removed:** Default Next config might still run; monorepo edge-case warnings possible.

---

## `apps/web/postcss.config.mjs`

**What it does:** Registers Tailwind v4 PostCSS plugin `@tailwindcss/postcss`.

**Why:** Tailwind is applied through PostCSS in this setup.

**If removed:** `@import "tailwindcss"` in `globals.css` may not process → styles break.

---

## `apps/web/eslint.config.mjs`

**What it does:** ESLint flat config combining `eslint-config-next` presets and ignoring build folders.

**Why:** Lint rules aligned with Next + TypeScript.

**If removed:** `npm run lint` in web may fail or use wrong rules.

---

## `apps/web/.env.local.example`

**What it does:** Documents `NEXT_PUBLIC_API_BASE=http://localhost:4000`.

**Why:** So every developer points the browser to the correct API.

**If removed:** Onboarding slightly worse; app still defaults to localhost:4000 in code.

---

## `apps/web/.gitignore`

**What it does:** Tells git to ignore `.next/`, `node_modules/`, env files, etc.

**Why:** Build output and secrets should not be committed.

---

## `apps/web/README.md`

**What it does:** Default create-next-app documentation.

**Why:** Template leftover.

**Conflict note:** Root `README.md` is the **accurate** run instructions for this monorepo (`npm run dev:web` / `dev:api`). The web README’s single `npm run dev` is **misleading** if run only inside `apps/web` without reading root scripts — in interview say: “I rely on the root README for the monorepo.”

---

## `apps/web/AGENTS.md` and `apps/web/CLAUDE.md`

**What they do:** Short agent/IDE helper notes (`CLAUDE.md` just points at `AGENTS.md`).

**Why:** Remind contributors that Next 16 may differ from older docs.

**If removed:** No runtime effect.

---

## `apps/web/public/*.svg` (`next.svg`, `vercel.svg`, `globe.svg`, `window.svg`, `file.svg`)

**What they do:** Static assets from create-next-app.

**Why they might exist:** Template branding / placeholders.

**Used?** **No references** in `apps/web/src/**` — **unused** in current UI.

**If removed:** Nothing breaks unless you later `<Image src="/next.svg" />`.

---

## `apps/web/src/app/globals.css`

**What it does:** Global styles + Tailwind v4 import + CSS variables for background/foreground.

**Why:** One place for theme colors; `layout.tsx` imports it once for all pages.

**Key block:**

```1:18:apps/web/src/app/globals.css
@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}
...
:root.dark {
  --background: #0a0a0a;
  --foreground: #ededed;
}
```

- **`@import "tailwindcss"`:** pulls in Tailwind (v4 style).  
- **`:root` / `:root.dark`:** CSS variables; `next-themes` toggles `class="dark"` on `<html>` (see layout), and your theme extension uses these vars via Tailwind `@theme inline`.

**If removed:** Pages lose base styling and Tailwind utilities may not apply.

---

## `apps/web/src/app/layout.tsx`

**What it does:** Root HTML shell: fonts (Geist), metadata, wraps all pages in `ThemeProvider`.

**Who imports it:** Next.js automatically — you never import `layout.tsx` yourself.

**Key code:**

```16:19:apps/web/src/app/layout.tsx
export const metadata: Metadata = {
  title: "Resume & Cover Letter Builder",
  description: "Generate a tailored resume and cover letter in seconds.",
};
```

- **`export const metadata`:** Next App Router API for `<title>` and SEO description.

```27:35:apps/web/src/app/layout.tsx
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
```

- **`suppressHydrationWarning`:** avoids React hydration warnings when `next-themes` adjusts `<html>` class on client vs server.  
- **`ThemeProvider ... attribute="class"`:** theme is stored as `light`/`dark` **class** on root — pairs with `globals.css` `:root.dark`.  
- **`{children}`:** the active route’s `page.tsx` renders here.

**If removed:** No pages render inside a valid HTML document from your app tree (Next would error / be unusable).

---

## `apps/web/src/app/page.tsx` (Landing `/`)

**What it does:** Marketing landing: links to `/builder`, `/sign-in`, `/sign-up`, includes `ThemeToggle`.

**Why:** Entry experience; no auth required.

**Notable:** Uses **`next/link`** `Link` for client-side navigation (fast, no full reload).

**State:** **None** — static presentation. Removing it breaks `/` route.

---

## `apps/web/src/app/sign-in/page.tsx`

**What it does:** Sign-in form; POST credentials to API; saves `userId`; navigates to `/builder`.

**Why:** Minimal auth UX for demo/MVP.

**Imports:** `next/link`, `next/navigation` (`useRouter`), `react` `useState`, `ThemeToggle`.

**Critical code — `postJson` helper:**

```10:18:apps/web/src/app/sign-in/page.tsx
async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error ?? `Request failed: ${res.status}`);
  return json as T;
}
```

- **`async function`:** returns a Promise; allows `await` inside.  
- **`<T>`:** generic — caller picks response shape, e.g. `{ userId: string }`.  
- **`fetch`:** browser HTTP API.  
- **`JSON.stringify(body)`:** turns JS object into JSON string for body.  
- **`.catch(() => ({}))`:** if response body is not JSON, avoid crash — use empty object.  
- **`if (!res.ok)`:** HTTP 4xx/5xx → throw so `try/catch` in `onSubmit` runs.  
- **`return json as T`:** tells TypeScript “trust this shape” (runtime could still lie — server should be correct).

**State:**

```23:26:apps/web/src/app/sign-in/page.tsx
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
```

- **`email` / `setEmail`:** controlled inputs — React is source of truth for input value.  
- **`loading`:** disables button, swaps label text.  
- **`error`:** string message or null.

**Submit handler:**

```28:40:apps/web/src/app/sign-in/page.tsx
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await postJson<{ userId: string }>("/v1/auth/signin", { email, password });
      localStorage.setItem("rcb_user_id", res.userId);
      router.push("/builder");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }
```

- **`e.preventDefault()`:** stop browser full page form submit.  
- **`localStorage.setItem`:** persists string in browser tab storage.  
- **`router.push`:** client navigation to `/builder`.  
- **`finally`:** always clears loading flag success or fail.

**Re-render triggers:** Any `setState` causes React to re-run the component function and diff the DOM (e.g. typing updates inputs; error box appears when `setError` runs).

**If removed:** Users cannot sign in from UI.

---

## `apps/web/src/app/sign-up/page.tsx`

**Same structure as sign-in** but calls **`/v1/auth/signup`**, password `minLength={8}` in the input (HTML validation). Same `postJson`, same `localStorage` key.

**If removed:** No registration UI.

---

## `apps/web/src/app/builder/page.tsx` (core feature)

**What it does:** “Protected” builder: job description textarea, PDF upload, generate button, displays resume preview, cover letter, ATS panels.

**Why:** This is the **main product surface**.

**Imports:** `useEffect`, `useMemo`, `useState`, `Link`, `useRouter`, `ThemeToggle`.

### Types at top

```8:9:apps/web/src/app/builder/page.tsx
type ResumeArtifact = { summary: string; bullets: string[]; skills?: string[] };
type AtsResult = { score: number; strengths: string[]; gaps: string[]; suggestedEdits: string[] };
```

- **Why local types:** Duplicates `@app/shared` shapes for the UI only — faster iteration, but **two sources of truth** risk.

### `getUserId`

```13:17:apps/web/src/app/builder/page.tsx
function getUserId() {
  const key = "rcb_user_id";
  const existing = globalThis.localStorage?.getItem(key);
  return existing;
}
```

- **`globalThis`:** works in browser and some other JS environments.  
- **`?.`:** optional chaining — if localStorage missing, don’t throw.

### `postJson` in this file — **defined but NOT used**

```19:30:apps/web/src/app/builder/page.tsx
async function postJson<T>(path: string, body: unknown, userId?: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(userId ? { "x-user-id": userId } : {}) },
    body: JSON.stringify(body)
  });
  ...
}
```

**Interview honesty:** This helper is **dead code** right now. `onGenerate` uses raw `fetch` with `FormData` instead. **Why it might exist:** planned JSON endpoints (`/v1/resume/generate`, etc.) from the same page, or copy-paste from sign-in. **Safe improvement:** delete it or use it for future “save resume” API.

### State

```34:43:apps/web/src/app/builder/page.tsx
  const [jobDescription, setJobDescription] = useState(
    "We need a Next.js developer with React, Node, and API experience. Build UI and integrate services."
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resume, setResume] = useState<ResumeArtifact | null>(null);
  const [coverLetter, setCoverLetter] = useState<string | null>(null);
  const [ats, setAts] = useState<AtsResult | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
```

- **Initial `jobDescription`:** demo text so the textarea isn’t empty.  
- **`resume` / `coverLetter` / `ats`:** `null` until successful generate — drives conditional UI (“Generate to see…”).

### `useMemo` — `canRun`

```45:45:apps/web/src/app/builder/page.tsx
  const canRun = useMemo(() => jobDescription.trim().length >= 20 && Boolean(pdfFile), [jobDescription, pdfFile]);
```

- **`useMemo`:** memoizes a computed value; recalculates only when `jobDescription` or `pdfFile` changes.  
- **Why:** Avoids recalculating on unrelated renders (minor perf / clarity). Could be plain `const` — **not wrong** either way at this size.

### `useEffect` — auth gate

```47:54:apps/web/src/app/builder/page.tsx
  useEffect(() => {
    const id = getUserId();
    if (!id) {
      router.replace("/sign-in");
      return;
    }
    setUserId(id);
  }, []);
```

- **When it runs:** After first paint on client, once (`[]` = no dependencies → “mount only”).  
- **`router.replace`:** like `push` but doesn’t add a history entry — user can’t “back” into a broken state as easily.  
- **If removed:** Unauthenticated users could see the builder UI until they hit an API error — **bad UX / security smell**.

**Dependency array `[]`:** “run on mount only.” If you added `router` to deps, effect might re-run more often (Next’s `router` identity can be stable — follow ESLint `react-hooks/exhaustive-deps` guidance).

### `onGenerate` — multipart fetch

```74:82:apps/web/src/app/builder/page.tsx
      const form = new FormData();
      form.append("jobDescription", jobDescription);
      form.append("resumePdf", pdfFile);

      const res = await fetch(`${API_BASE}/v1/builder/generate-pdf`, {
        method: "POST",
        headers: { "x-user-id": userId },
        body: form
      });
```

- **`FormData`:** browser type for `multipart/form-data` — **do not** set `content-type` manually; browser sets boundary.  
- **`resumePdf`:** must match multer field name in API (`upload.single("resumePdf")`).  
- **`x-user-id` header:** sent for future use; **server route shown does not validate it** — say that clearly in interview.

**If this file removed:** The app’s main value proposition is gone.

---

## `apps/web/src/components/theme-provider.tsx`

**What it does:** Thin wrapper re-exporting `next-themes`’s `ThemeProvider`.

**Why:** Keeps `layout.tsx` import path stable (`@/components/...`) and isolates library in one file.

**If removed:** Dark mode provider missing — `useTheme` in toggle breaks.

---

## `apps/web/src/components/theme-toggle.tsx`

**What it does:** Button toggling light/dark; avoids hydration mismatch.

**Key pattern:**

```7:10:apps/web/src/components/theme-toggle.tsx
  const { theme, setTheme, systemTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
```

- **Problem solved:** On server, theme is unknown; rendering “Dark” immediately can mismatch client.  
- **Solution:** `mounted` starts `false` → button shows placeholder / disabled until client effect runs.

**If removed:** Users lose theme control (still have system colors partially via CSS).

---

## Routing table (App Router)

Routes come from **folder + `page.tsx` file path** under `src/app`.

| Path | File | Purpose |
|------|------|---------|
| `/` | `src/app/page.tsx` | Landing / marketing |
| `/sign-in` | `src/app/sign-in/page.tsx` | Login |
| `/sign-up` | `src/app/sign-up/page.tsx` | Register |
| `/builder` | `src/app/builder/page.tsx` | Main builder (client-side “protection”) |

**No `middleware.ts`** in this repo — no Next edge middleware.

---

## “Protected route” — how it works **here**

**Analogy — private club with a guard:** The **builder page** is the club. The **useEffect** is the guard at the door checking your **wristband** (`localStorage` value). No wristband → redirected to **sign-in desk**.

**Not a real guard:** Anyone can paste another user’s `userId` into `localStorage` in DevTools — there is **no server session check** on page load.

---

## Context

**React Context for auth:** **Not used.**  
**`ThemeProvider`:** uses **React Context internally** inside `next-themes` — you don’t write `createContext` yourself.

**Why not props for theme?** Theme is needed deep in the tree; passing props through every layer is tedious (“prop drilling”). Provider is the **shared backpack** analogy.

---

## All API calls from the frontend (complete list)

| # | Where | Trigger | Endpoint | Success | Failure |
|---|-------|---------|----------|---------|---------|
| 1 | `sign-in/page.tsx` `onSubmit` | Form submit | `POST /v1/auth/signin` | `localStorage` + navigate `/builder` | `setError(message)` |
| 2 | `sign-up/page.tsx` `onSubmit` | Form submit | `POST /v1/auth/signup` | same | same |
| 3 | `builder/page.tsx` `onGenerate` | Button click | `POST /v1/builder/generate-pdf` (multipart) | `setResume`, `setCoverLetter`, `setAts` | `setError` |

**Not called from UI:** `GET/POST /v1/resumes`, `POST /v1/resume/generate`, `POST /v1/cover-letter/generate`, `POST /v1/ats/score`, `POST /v1/ats/score-pdf` — these exist for API completeness / tests / future UI.

---

## Custom hooks

**You did not author a `useAuth`-style file.** `useTheme` is a **library hook** from `next-themes`. **Definition of custom hook:** a function named `useSomething` that calls other hooks — reusable stateful logic. **None in `src/` besides inline usage.**

---

# Part 3 — Backend complete breakdown

---

## Root `package.json` (monorepo)

**Workspaces:**

```4:7:package.json
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
```

**`npm install` at root:** installs all workspace packages and hoists dependencies when possible — **one lockfile** (`package-lock.json`).

**`npm run dev`:**

```9:9:package.json
    "dev": "npm run dev -w @app/web & npm run dev -w @app/api",
```

- **`-w @app/web`:** npm workspace flag — “run this script in package named `@app/web`”.  
- **`&`:** run web dev server in **background**, then start API in foreground in the same shell (shell-dependent; **root README recommends two terminals** — more reliable).

---

## `apps/api/package.json`

**`"type": "module"`:** Node treats `.js` as **ESM** — matches `import`/`export` syntax.

**Prisma block:** tells CLI where schema lives.

**Scripts:**

| Script | Meaning |
|--------|---------|
| `dev` | `tsx watch src/server.ts` — run TypeScript directly + restart on file changes. |
| `build` | `tsc -p tsconfig.build.json` — compile `src/**/*.ts` to `dist/` (tests excluded). |
| `start` | `node dist/server.js` — production entry. |
| `test` | `vitest run` — unit tests once. |
| `prisma:*` | Schema generate/validate/migrate commands. |
| `lint` | `eslint .` — **currently fails** because there is **no** `eslint.config.*` in `apps/api` (ESLint 9 expects flat config). **Fix:** add config or remove script. |

---

## `apps/api/tsconfig.json` and `tsconfig.build.json`

- **Base `tsconfig.json`:** `rootDir: "."` includes `vitest.config.ts` for tooling.  
- **`tsconfig.build.json`:** `rootDir: "src"`, excludes `*.test.ts` — production compile boundary.

**If misaligned:** `dist/` layout wrong or tests ship to production.

---

## `apps/api/vitest.config.ts`

**What it does:** Vitest runner config: Node environment, v8 coverage reporters.

**Who runs it:** `npm test` in API workspace.

---

## `apps/api/src/server.ts`

**Entry point** (dev + prod after build).

```8:8:apps/api/src/server.ts
dotenv.config({ path: path.resolve(__dirname, "../.env") });
```

- Loads **`.env` next to `dist/`** when running compiled output (`dist/server.js` → `../.env` is `apps/api/.env`). When running via `tsx src/server.ts`, `__dirname` is still the folder containing the executed file — **verify in your deployment** that `.env` path resolves correctly.

```10:15:apps/api/src/server.ts
const port = Number(process.env.PORT ?? 4000);
const app = createApp();

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
```

- **`Number(...)`:** coerces string env to number.  
- **`app.listen`:** starts TCP server.

**If removed:** No HTTP server.

---

## `apps/api/src/app.ts` — entire Express app + routes

**What it does:** Wires middleware + **all route handlers** (there is no separate `routes/` or `controllers/` folder — **intentional for small apps**, tradeoff: file grows large).

### Middleware stack (top)

```20:22:apps/api/src/app.ts
  const corsOrigin = process.env.CORS_ORIGIN;
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
  app.use(express.json({ limit: "2mb" }));
```

- **`app`:** Express application object — the “phone switchboard” for HTTP.  
- **`app.use`:** register middleware — runs for requests hitting matching paths (here: all).  
- **`cors(...)`:** **Cross-Origin Resource Sharing** — browser security feature; server must allow your Next origin to read responses from JS. If `CORS_ORIGIN` unset, you rely on default behavior (OK for local hack, **tighten in prod**).  
- **`express.json({ limit: "2mb" })`:** parses JSON bodies into `req.body` — **analogy:** translator that turns JSON text into JS object; size cap prevents huge payloads.

### Health check

```24:26:apps/api/src/app.ts
  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
```

- **`_req`:** underscore = intentionally unused param.

### AI JSON routes (not used by current UI)

- **`POST /v1/resume/generate`** — validates with **`GenerateRequestSchema`** from `@app/shared`, calls `ai.generateResume`, validates response with **`GenerateResumeResponseSchema`**.  
- **`POST /v1/cover-letter/generate`** — same pattern for cover letter string.  
- **`POST /v1/ats/score`** — inline `BodySchema` for job description + resume text.

**Why Zod `.safeParse`:** returns `{ success, data | error }` instead of throwing — you return **400** with structured validation errors.

### Multer upload config

```68:71:apps/api/src/app.ts
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB
  });
```

- **`memoryStorage`:** file bytes live in RAM as `Buffer` — fine for small PDFs; for huge files use disk storage.  
- **`limits.fileSize`:** rejects oversized uploads.

### PDF extraction pattern (used twice)

```85:91:apps/api/src/app.ts
    const pdfExtract = new PDFExtract();
    const data = await pdfExtract.extractBuffer(req.file.buffer, {});
    const resumeText = (data.pages ?? [])
      .flatMap((p) => p.content ?? [])
      .map((c) => c.str ?? "")
      .join("\n")
      .trim();
```

- Flattens PDF text items into one string for mock AI input + ATS scoring.

### **`POST /v1/builder/generate-pdf`** (main orchestration)

1. Validate `jobDescription` length.  
2. Validate uploaded PDF.  
3. Extract text.  
4. `createAiClient()` → mock generates resume + cover + ATS.  
5. Parse outputs through Zod schemas again — **defense in depth** if mock misbehaves.

### Auth routes

**Signup:**

```145:151:apps/api/src/app.ts
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const user = await prisma.user.create({
      data: {
        email: parsed.data.email.toLowerCase(),
        passwordHash
      }
    });
```

- **`bcrypt.hash(..., 10)`:** cost factor 10 — **slow on purpose** (like stirring a thick batter longer so brute-force attacks take ages).  
- **`.toLowerCase()` on email:** avoids `User@x.com` vs `user@x.com` duplicates.

**Signin:**

```167:168:apps/api/src/app.ts
    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });
```

- **Constant-time compare inside bcrypt** — mitigates timing attacks vs naive string compare.

### Persistence routes

- **`GET /v1/resumes`** — requires `x-user-id` header.  
- **`POST /v1/resumes`** — creates row with JSON resume blob + cover letter + optional ATS fields.

**UI does not call these yet** — “backend ready, frontend next sprint.”

**If `app.ts` removed:** API has no behavior.

---

## `apps/api/src/db.ts`

**What it does:** Singleton `PrismaClient` attached to `globalThis` in dev to avoid **too many DB connections** during hot reload.

```8:14:apps/api/src/db.ts
export const prisma =
  globalThis.__prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") globalThis.__prisma = prisma;
```

**If removed:** No database access.

---

## `apps/api/src/services/ai.ts`

**What it does:** `createAiClient()` returns **`mockClient()`** always.

**Mock logic (real examples):**

- **`extractKeywords`:** lowercases, strips punctuation, counts word frequency, removes stopwords, returns top tokens — **cheap “fake AI”** that still demonstrates ATS thinking.  
- **`generateResume`:** builds bullets mentioning extracted keywords.  
- **`scoreAts`:** score = % of JD keywords found in resume text; gaps = missing keywords.

**Why mock first:** No API keys, no cost, deterministic tests, fast interviews.

**Comment in code:** “Next step: add OpenAI/Anthropic adapters.”

---

## `apps/api/src/app.test.ts`

**What it does:** Vitest tests spinning up Express on ephemeral port using `app.listen(0)`.

**Covers:** resume generation, ATS score, resumes route 401 without header, PDF routes reject missing file.

**If removed:** CI loses safety net.

---

## `apps/api/prisma/schema.prisma`

**Models:**

- **`User`:** `id` (cuid), unique `email`, `passwordHash`, `resumes` relation.  
- **`Resume`:** per-user saved generation; `resumeJson` and `atsFeedback` as `Json` type; FK `onDelete: Cascade` — delete user deletes their resumes.

**Datasource:** PostgreSQL via `DATABASE_URL`.

---

## `apps/api/prisma/migrations/.../migration.sql`

**What it does:** SQL migration applied by Prisma migrate — creates tables, index, FK.

**Why:** Reproducible schema history — **analogy:** blueprint versions for your filing cabinet layout.

---

## `packages/shared/src/index.ts`

**What it does:** Central Zod schemas: `GenerateRequestSchema`, response schemas, exported inferred TS types.

**Who imports:** `apps/api/src/app.ts` and `apps/api/src/services/ai.ts` (types).

**Why Zod:** Single definition validates runtime input **and** types TypeScript — fewer mismatches between docs, code, and reality.

**If removed:** API must duplicate schemas or lose validation.

---

## `packages/shared/package.json`

**What it does:** Declares package name `@app/shared`, `exports` field for modern resolution, depends on `zod`.

**If removed:** Workspace link breaks.

---

## `apps/api/.env` (real secrets)

**Gitignored.** Do not paste in interviews. Use `.env.example` as the public template.

---

## `apps/api/dist/*` (compiled)

**What:** Output of `npm run build` in API. **Generated** — edited only by compiler.

---

# Part 4 — Full data flow scenarios

## 1) User registration flow

1. **`apps/web/src/app/sign-up/page.tsx`** — user fills form, `onSubmit` fires.  
2. **`postJson`** → `POST {API_BASE}/v1/auth/signup` with JSON `{ email, password }`.  
3. **`apps/api/src/app.ts`** — `BodySchema.safeParse` validates email + password length.  
4. **`prisma.user.findUnique`** — duplicate email check → **409** if exists.  
5. **`bcrypt.hash`** — hash password.  
6. **`prisma.user.create`** — insert `User` row.  
7. Response **201** `{ userId }`.  
8. **Frontend** stores `rcb_user_id`, navigates to `/builder`.

**Files touched (happy path):** `sign-up/page.tsx` → network → `server.ts` (boot) → `app.ts` → `db.ts` → PostgreSQL.

---

## 2) User login flow

Same as signup but **`POST /v1/auth/signin`**, `findUnique` user, **`bcrypt.compare`**, **401** on mismatch, **200** `{ userId }` on success.

---

## 3) Accessing “protected” route `/builder`

1. Next serves `builder/page.tsx`.  
2. **`useEffect`** reads `localStorage`.  
3. Missing → **`router.replace("/sign-in")`**.  
4. Present → **`setUserId(id)`** — enables UI logic (button still checks `userId`).

**No server round-trip for auth** on this step.

---

## 4) Main feature — generate from job description + PDF

1. User types JD (≥20 chars enforced client-side via `canRun` + server-side).  
2. User picks PDF → `pdfFile` state set.  
3. **`onGenerate`** builds `FormData`.  
4. **`fetch`** `POST /v1/builder/generate-pdf`.  
5. **`multer`** puts file in `req.file.buffer`.  
6. **`PDFExtract`** extracts text.  
7. **`createAiClient()`** mock produces resume, cover letter, ATS.  
8. JSON returned; React **`setResume` / `setCoverLetter` / `setAts`** updates UI.

---

# Part 5 — Core concepts from zero (using this repo)

## Middleware (Express)

**Simple:** Functions that run **before** your final handler, can modify `req`/`res` or short-circuit.

**Real example:** `app.use(express.json())` in `app.ts` — parses JSON.

**Analogy:** Airport security before you reach the gate.

---

## JWT (JSON Web Token)

**This project:** **Does not use JWT.** It returns `userId` and stores it in **`localStorage`**.

**If interviewer asks “where’s JWT?”:** “v1 uses a minimal demo auth. Production would issue signed JWTs or session cookies, validate server-side, and never trust client-sent user IDs alone.”

**Analogy:** JWT is a **tamper-resistant wristband printed by the club**; localStorage userId is a **sticky note** you wrote yourself.

---

## Password hashing

**Example:** `bcrypt.hash` / `bcrypt.compare` in `app.ts` signup/signin.

**Why:** Never store plaintext passwords — if DB leaks, attacker still lacks easy passwords.

**Analogy:** Store a **fingerprint** of the password, not the password itself; bcrypt is a slow fingerprint machine.

---

## HTTP methods

- **GET** `/health` — read status, no body.  
- **POST** everywhere else — create operations / RPC-style actions (generate, auth).

---

## Status codes (used)

| Code | Where | Meaning |
|------|-------|---------|
| 200 | Successful JSON | OK |
| 201 | signup, create resume | Created |
| 400 | validation / bad PDF | Bad request |
| 401 | bad login, missing `x-user-id` | Unauthorized |
| 409 | duplicate email | Conflict |

---

## CORS

**Example:** `cors()` in `app.ts` with optional `CORS_ORIGIN`.

**Why browsers block:** Without CORS headers, malicious site `evil.com` couldn’t read responses from `api.com` logged-in users — **same-origin policy**.

**Analogy:** API is a store; CORS headers are the **“ship to this address only”** list.

---

## Environment variables

**Examples:** `DATABASE_URL`, `NEXT_PUBLIC_API_BASE`, `PORT`, `CORS_ORIGIN`.

**Why:** Config changes per machine without code edits; secrets stay out of git.

---

## Async / await

**Example:** `await prisma.user.create(...)` in signup route.

**Why:** DB and bcrypt return Promises; `await` pauses the async function until done without blocking the whole Node event loop thread badly (still: offload CPU-heavy work carefully).

---

## Try / catch

**Example:** `onSubmit` in sign-in page wraps `postJson` — converts thrown errors to `setError`.

---

## State management & re-rendering

**Example:** `useState` for `resume` in builder — `setResume` triggers re-render to show preview.

**No Redux/Zustand** — local component state only.

---

## Lifting state

**Not heavily used** — mostly each page owns its state. **`ThemeProvider`** lifts theme state implicitly via context from `next-themes`.

---

# Part 6 — Commands and setup

## Prerequisites

Root `README.md` recommends **Node.js 22+** (23 OK).

## Install (from repo root)

```bash
npm install
```

- **`npm`:** Node package manager.  
- **`install`:** reads `package-lock.json` + workspace `package.json` files, downloads `node_modules`.  
- **Workspaces:** installs dependencies for `@app/web`, `@app/api`, `@app/shared` in one tree.

## Database

1. Create PostgreSQL DB (e.g. Neon per `.env.example` comment).  
2. Copy `apps/api/.env.example` → `apps/api/.env` and set `DATABASE_URL`.  
3. From repo root or API workspace, run Prisma migrate (see `apps/api` scripts):  
   - **`npm run prisma:migrate -w @app/api`** — applies migrations in dev (creates tables).  
   - **`npm run prisma:generate -w @app/api`** — generates Prisma Client types.

**What `prisma migrate dev` does:** compares schema to DB, writes migration SQL, applies it, regenerates client.

## Run dev servers (recommended)

**Terminal A:**

```bash
cd "/path/to/Resume"
npm run dev:api
```

- **`npm run dev:api`:** root script → `npm run dev -w @app/api` → `tsx watch src/server.ts` — API hot reload.

**Terminal B:**

```bash
cd "/path/to/Resume"
npm run dev:web
```

- **`next dev`** on port 3000.

**Copy env for web:**

```bash
cp apps/web/.env.local.example apps/web/.env.local
```

## Run both from one command (root)

```bash
npm run dev
```

Uses `&` to background web — OK on Mac/Linux; if flaky, use two terminals.

## Tests

```bash
npm test
```

Root runs `npm run test -ws` — each workspace’s test script. Web echoes “no tests yet”; API runs Vitest.

## Production-ish run

```bash
npm run build
```

Root builds **web then API** (`&&`). Then:

```bash
npm run start -w @app/web
npm run start -w @app/api
```

API `start` runs **`node dist/server.js`** — requires **`npm run build -w @app/api`** first so `dist/` exists.

---

# Part 7 — Interview mode (Q&A)

## 20 frontend questions (from this codebase)

1. **Why is `sign-in/page.tsx` marked `"use client"`?** — It uses `useState` and `fetch` in the browser; server components can’t use those hooks directly.  
2. **What is `API_BASE`?** — `NEXT_PUBLIC_API_BASE` with localhost fallback — tells the browser where Express lives.  
3. **Why `NEXT_PUBLIC_` prefix?** — Next inlines public env vars into client bundles; non-public secrets must not use this prefix.  
4. **Why controlled inputs (`value` + `onChange`)?** — React state is source of truth; easy validation and loading states.  
5. **What does `e.preventDefault()` do in the form?** — Prevents classic HTML navigation on submit.  
6. **Why `localStorage` for auth?** — MVP simplicity; survives refresh; **not secure** for production alone.  
7. **How is `/builder` “protected”?** — `useEffect` checks `localStorage` and `router.replace` if missing.  
8. **Why `router.replace` vs `push`?** — Avoids back-button returning to a gated page without auth.  
9. **What is `useMemo` doing for `canRun`?** — Derived boolean for button disabled state from JD + PDF presence.  
10. **Why `FormData` in builder?** — Multipart upload for binary PDF; JSON alone can’t carry file bytes cleanly.  
11. **Why not set `Content-Type` for multipart manually?** — Browser must add multipart boundary automatically.  
12. **What happens if API returns 401 on sign-in?** — `postJson` throws; catch sets `error` state; UI shows red box.  
13. **Why duplicate `postJson` in three files?** — Convenience / not extracted to `lib/api.ts` yet — tradeoff: duplication vs DRY utility module.  
14. **Is `postJson` in `builder/page.tsx` used?** — **No — dead code** as of current tree; candidate for deletion or reuse.  
15. **Why `ThemeToggle` disables until `mounted`?** — Prevents SSR/client theme mismatch hydration warnings.  
16. **What does `ThemeProvider` in `layout.tsx` do?** — Supplies theme context for `useTheme`.  
17. **Where are routes defined?** — App Router folders: `src/app/*/page.tsx` paths.  
18. **Why landing page has no state?** — Static marketing; faster, simpler.  
19. **Why `Link` instead of `<a href>`?** — Client-side transitions within Next app.  
20. **What breaks if `globals.css` import removed from layout?** — Tailwind/theme variables may not apply → broken styling.

## 15 backend questions

1. **Why Express instead of Next API routes?** — Clear separation: UI server vs JSON API; easier to scale/reuse API independently.  
2. **What does `createApp()` return?** — Configured Express app object (no listen yet — good for tests).  
3. **Why `multer.memoryStorage`?** — Simplifies PDF handling to `Buffer` for `pdf.js-extract`.  
4. **Why validate with Zod after multer routes?** — Multer gives strings/files; still need domain validation (JD length, PDF type).  
5. **Why two PDF routes (`score-pdf` vs `builder/generate-pdf`)?** — Composition: one could score only; builder orchestrates full pipeline.  
6. **Why bcrypt cost 10?** — Balance security vs latency; tunable.  
7. **Why lowercase emails?** — Normalization prevents duplicate accounts.  
8. **Why 409 on duplicate signup?** — HTTP semantics for conflict with existing resource.  
9. **Why generic 401 message on signin?** — Avoid leaking whether email exists.  
10. **What Prisma relation `onDelete: Cascade` do?** — Deletes resumes when user deleted — keeps orphans out.  
11. **Why index on `(userId, createdAt desc)`?** — Speeds “list my last 25 resumes” query.  
12. **Why `Prisma.JsonNull` handling in create resume?** — Distinguish SQL NULL vs JSON null for optional `atsFeedback`.  
13. **Why `/health` route?** — Load balancers and uptime checks.  
14. **Why `express.json` limit 2mb?** — Protects server from huge JSON payloads.  
15. **Why is `createAiClient` mock-only?** — v1 ships without external LLM keys; predictable + testable.

## 10 architecture questions

1. **Why monorepo?** — Shared package for schemas; one clone, coordinated versioning.  
2. **Why `@app/shared` only consumed by API here?** — Web duplicates types — faster bootstrapping; future: import shared into Next with proper TS config.  
3. **Why separate ports 3000/4000?** — Different processes; mimics real deployments (static UI + API).  
4. **Biggest security gap?** — `x-user-id` trust model + no JWT/session + builder route ignores header anyway.  
5. **How would you harden auth?** — HttpOnly cookies + server sessions or JWT access/refresh, verify on every mutation, tie generations to userId server-side.  
6. **Why PostgreSQL?** — Relational integrity for users/resumes; Prisma ergonomics.  
7. **Why Vitest supertest-like manual `listen(0)`?** — No extra dependency; spins real HTTP for `fetch`.  
8. **Why CORS env optional?** — Dev convenience; prod should set explicit origin(s).  
9. **What’s the deployment shape?** — Web to Vercel/Netlify; API to Render/Fly/Railway; DB managed Postgres.  
10. **Next improvement you’d pitch?** — Wire `/v1/resumes` to UI + real LLM adapter behind feature flag.

### Tradeoffs & alternatives

| Decision | Tradeoff | Alternative |
|----------|-----------|---------------|
| Express in separate app | Two deployables | Next Route Handlers only — simpler deploy, less separation |
| Mock AI | Not “real AI” | OpenAI SDK + streaming + cost controls |
| localStorage auth | Insecure / XSS sensitive | Cookie sessions + CSRF protections |
| Zod in shared package | Extra package | OpenAPI codegen or tRPC end-to-end types |
| Inline route handlers | `app.ts` grows | Routers/controllers/modules |

---

# Part 8 — Explain like I built it (spoken script)

“I built a **monorepo** with a **Next.js 16** frontend and a **Node + Express** API backed by **PostgreSQL** through **Prisma**. The product idea is simple: paste a **job description**, upload your **resume PDF**, and get a **tailored resume preview**, a **cover letter draft**, and **ATS-style feedback**.

On the frontend I used the **App Router**: `layout.tsx` sets global fonts and wraps the app in **`next-themes`** so dark mode works without prop drilling. Each route is just a folder with a `page.tsx`. The landing page is static. Sign-in and sign-up are **client components** using **`useState`** and **`fetch`** to hit the API, then I store the returned **`userId` in `localStorage`** as a deliberate **MVP** so I didn’t have to build cookies and JWT on day one — I’d replace that with real sessions for production.

The builder page is the core. On mount, a **`useEffect`** acts like a lightweight guard: if there’s no `rcb_user_id`, I **`replace` route to `/sign-in`**. When generating, I don’t send JSON — I use **`FormData`** because **`multer`** on the server expects multipart file upload. The API extracts text with **`pdf.js-extract`**, then runs my **`createAiClient`**, which in v1 is a **mock** keyword-based generator so the system works offline and tests stay deterministic — the code is structured so I can drop in OpenAI or Anthropic later.

On the backend everything is wired in **`createApp()`**: **CORS**, **JSON body parsing**, **multer** for PDFs, **Zod validation**, **bcrypt** password hashing, and **Prisma** persistence. I also added **Vitest** tests around the generate and ATS endpoints and the auth header requirement for listing resumes.

If I continued, I’d **remove unused web dependencies**, **delete or reuse the unused `postJson` in builder**, **make the API actually validate `x-user-id` against the database on generate**, **connect the `/v1/resumes` save/list endpoints to the UI**, and **swap the mock AI for a real provider with rate limits and logging**.”

---

## Quick rebuild checklist (mental)

1. `npm init` workspaces layout (`apps/web`, `apps/api`, `packages/shared`).  
2. Next app in `apps/web` with App Router pages.  
3. Express `createApp` + `server.ts` entry.  
4. Prisma schema + migrate; `User` + `Resume`.  
5. Shared Zod schemas package; import in API.  
6. Auth: bcrypt + Prisma create/find.  
7. Builder: multer + PDF extract + mock AI orchestration.  
8. Vitest smoke tests.  

---

## Appendix — nested `.git` under `apps/web/`

This workspace contains a **`.git` directory inside `apps/web/`** in addition to the root repo. That usually means **`apps/web` was once initialized as its own git repository** (for example by running `git init` or `create-next-app` in a nested folder) and was later folded into a monorepo without removing the inner metadata.

**Runtime impact:** **None** — Next.js does not care.  
**Team impact:** Confusing `git status`, accidental commits to wrong repo, duplicated hooks.  
**What you’d do:** Remove `apps/web/.git` **only if** the team agrees the monorepo root is the single source of truth (backup first).

---

_End of document._
