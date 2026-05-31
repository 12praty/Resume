# Resume & Cover Letter Builder — Interview Guide

> A complete, beginner-friendly walkthrough of **this exact codebase**.
> Read top-to-bottom and you'll be able to explain, defend, and rebuild it.

---

## Table of contents

1. [Part 1 — Full project architecture](#part-1--full-project-architecture)
2. [Part 2 — Frontend file-by-file](#part-2--frontend-file-by-file)
3. [Part 3 — Backend file-by-file](#part-3--backend-file-by-file)
4. [Part 4 — Full data-flow scenarios](#part-4--full-data-flow-scenarios)
5. [Part 5 — Core concepts from zero](#part-5--core-concepts-from-zero)
6. [Part 6 — Commands and setup](#part-6--commands-and-setup)
7. [Part 7 — Interview-mode Q&A](#part-7--interview-mode-qa)
8. [Part 8 — Explain like I built it](#part-8--explain-like-i-built-it)

---

## What this project is (one paragraph)

A **Resume & Cover Letter Builder** SaaS. The user signs up, uploads their resume PDF + pastes a job description, and gets back: (1) a tailored resume, (2) a draft cover letter, (3) an "ATS score" with strengths, gaps, and suggested edits. Everything they save is listed in their History tab.

It's a **monorepo** with three packages:

```
Resume/
├── apps/
│   ├── api/       → Node/Express backend (Postgres via Prisma)
│   └── web/       → Next.js (App Router) frontend
└── packages/
    └── shared/    → TypeScript + Zod types shared by both apps
```

**Real-world analogy.** Think of a restaurant:
- `apps/web` = the dining room (what customers see and touch).
- `apps/api` = the kitchen (where food is prepared).
- `packages/shared` = the printed menu both the dining room and kitchen agree on (so the waiter can't shout in an order the kitchen doesn't recognize).

---

# Part 1 — Full project architecture

## 1.1 The monorepo wiring

The root `package.json` declares **npm workspaces**:

```7:11:package.json
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
```

**What this means:** running `npm install` once at the root installs dependencies for `apps/api`, `apps/web`, and `packages/shared`. They can also reference each other by package name. For example the API's `package.json` says:

```24:24:apps/api/package.json
    "@app/shared": "file:../../packages/shared",
```

So when the API does `import { GenerateRequestSchema } from "@app/shared"`, Node looks up the workspace `@app/shared` and finds it at `packages/shared/src/index.ts`. Both the API and Web app share the **exact same Zod schemas and TypeScript types** — there is no chance of a mismatched request shape.

## 1.2 How frontend and backend talk

They are **two separate processes** that talk over HTTP:

- **Frontend** (`apps/web`) runs on **`http://localhost:3000`** (Next.js dev server).
- **Backend** (`apps/api`) runs on **`http://localhost:4000`** (Express).

The frontend is told the backend's URL through a build-time env var:

```7:7:apps/web/src/app/builder/page.tsx
const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";
```

> **Why `NEXT_PUBLIC_` prefix?** Next.js only exposes env variables to the **browser** if they start with `NEXT_PUBLIC_`. Without that prefix, env vars are server-only (a security feature so you don't leak DB passwords to the page).

The example file shows it:

```1:1:apps/web/.env.local.example
NEXT_PUBLIC_API_BASE=http://localhost:4000
```

The backend allows the frontend to call it because of CORS (the express `cors` middleware):

```20:21:apps/api/src/app.ts
  const corsOrigin = process.env.CORS_ORIGIN;
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
```

If `CORS_ORIGIN` isn't set, `cors` defaults to "allow all origins" — fine for local development. In production you'd set `CORS_ORIGIN=https://yourdomain.com`.

## 1.3 What happens when a user opens the app

Imagine the user types `http://localhost:3000` in the browser:

1. Next.js receives the HTTP request.
2. The **root layout** runs first:
   ```26:38:apps/web/src/app/layout.tsx
   export default function RootLayout({
     children
   }: Readonly<{ children: React.ReactNode }>) {
     return (
       <html
         lang="en"
         className={`${inter.variable} ${display.variable} h-full antialiased`}
         suppressHydrationWarning
       >
         <body className="min-h-full bg-surface-1 text-fg font-sans">
           <ThemeProvider
   ```
   This is the `<html>` and `<body>` for **every** page. Two big things happen here:
   - Google Fonts (`Inter` + `Plus Jakarta Sans`) get loaded **automatically** by `next/font/google`.
   - All children are wrapped in `<ThemeProvider>` (light/dark mode) and `<ToastProvider>` (notifications).
3. Because the URL is `/`, Next.js renders `apps/web/src/app/page.tsx` (the landing page) inside that layout. This is a **server component** — there's no `"use client"` at the top — so the HTML is generated on the server and sent to the browser.
4. The browser displays the HTML, then "hydrates" it (React takes over, attaching click handlers etc.).

If the user clicks **"Get started"** they go to `/sign-up`, which is `apps/web/src/app/sign-up/page.tsx` (a client component because it uses `useState` for the form).

## 1.4 Where the React tree starts

There is no `index.tsx` in this project (that's old `create-react-app`). Next.js's **App Router** uses file-based routing:

| URL | File | Type |
|---|---|---|
| `/` | `apps/web/src/app/page.tsx` | Server Component |
| `/sign-in` | `apps/web/src/app/sign-in/page.tsx` | Client Component |
| `/sign-up` | `apps/web/src/app/sign-up/page.tsx` | Client Component |
| `/builder` | `apps/web/src/app/builder/page.tsx` | Client (inside `AppShell`) |
| `/builder/history` | `apps/web/src/app/builder/history/page.tsx` | Client |
| `/builder/settings` | `apps/web/src/app/builder/settings/page.tsx` | Client |
| Anything else | `apps/web/src/app/not-found.tsx` | Server (404) |

Every `page.tsx` is wrapped by the **nearest** `layout.tsx`. So `/builder/history` is wrapped by `app/builder/layout.tsx`, which is wrapped by `app/layout.tsx`. Layouts compose like Russian dolls.

## 1.5 Where the backend server starts

Single entry point:

```1:16:apps/api/src/server.ts
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const port = Number(process.env.PORT ?? 4000);
const app = createApp();

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`API listening on http://localhost:${port}`);
});
```

Line by line:

- `import dotenv from "dotenv"` — loads variables from `.env` files into `process.env`.
- `path` + `fileURLToPath` — convert `import.meta.url` into a regular file path so `dotenv` knows where `apps/api/.env` is. (ESM modules don't have `__dirname` like CommonJS does — we have to compute it.)
- `dotenv.config({ path: ... })` — actually loads `apps/api/.env` (containing `DATABASE_URL` and `PORT`) into `process.env`.
- `createApp()` — defined in `app.ts`, returns a fully-configured Express app (routes + middleware). Splitting "create the app" from "listen on port" is a key testing pattern — see `app.test.ts`, where tests build the app without ever opening port 4000.
- `app.listen(port, callback)` — actually starts the HTTP server.

## 1.6 How an API call flows in this project (concrete example)

Take the most important path: **user generates a tailored resume**.

### Plain-English flow

```
User uploads PDF + JD on /builder
        ↓
Click "Generate" → onGenerate() handler in apps/web/src/app/builder/page.tsx
        ↓
fetch("http://localhost:4000/v1/builder/generate-pdf", { method: "POST", body: FormData })
        ↓
Express middleware: cors → multer.single("resumePdf")  (parses the file)
        ↓
Route handler in apps/api/src/app.ts (lines 102-132)
        ↓
PDF text extraction (pdf.js-extract)
        ↓
ai.generateResume(...)  + ai.generateCoverLetter(...) + ai.scoreAts(...)
        ↓
res.json({ resume, coverLetter, ats, extractedChars })
        ↓
Frontend setResume(...), setCoverLetter(...), setAts(...) → React re-renders
        ↓
Result panels appear (animated stagger), toast says "Resume tailored"
```

### Mermaid version

```mermaid
flowchart LR
  U[User]
  subgraph Frontend [apps/web — Next.js :3000]
    P[builder/page.tsx]
    F[fetch API]
  end
  subgraph Backend [apps/api — Express :4000]
    M1[cors middleware]
    M2["multer.single('resumePdf')"]
    R[POST /v1/builder/generate-pdf]
    PDF[pdf.js-extract]
    AI[services/ai.ts]
  end
  DB[(Postgres / Neon)]

  U -->|"clicks Generate"| P
  P --> F
  F -->|HTTP POST FormData| M1
  M1 --> M2 --> R
  R --> PDF --> AI --> R
  R -->|"JSON: resume, coverLetter, ats"| F
  F --> P
  P -->|"Save to history"| F
  F -->|"POST /v1/resumes"| R
  R --> DB
```

### Where each step lives

- **Click handler:** `onGenerate` callback at `apps/web/src/app/builder/page.tsx` (lines 109-150).
- **Fetch:**
  ```129:135:apps/web/src/app/builder/page.tsx
        const res = await fetch(`${API_BASE}/v1/builder/generate-pdf`, {
          method: "POST",
          headers: { "x-user-id": userId },
          body: form
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.error ?? `Request failed: ${res.status}`);
  ```
- **Backend route:** `apps/api/src/app.ts` lines 102-132.
- **AI call:** `apps/api/src/services/ai.ts` (a deterministic mock that does keyword extraction; see Part 3).

## 1.7 Where environment variables live, and why

| Variable | File | Read by | Purpose |
|---|---|---|---|
| `DATABASE_URL` | `apps/api/.env` | `apps/api/src/db.ts` (via Prisma) | Postgres connection string (Neon) |
| `PORT` | `apps/api/.env` | `apps/api/src/server.ts` | Which port Express listens on |
| `CORS_ORIGIN` | `apps/api/.env` (optional, not set today) | `apps/api/src/app.ts` line 20 | Lock CORS to one origin in production |
| `NEXT_PUBLIC_API_BASE` | `apps/web/.env.local` (not committed) | All client components calling the API | Tells the browser where the API lives |

**Why `.env` is in `.gitignore`:** the root `.gitignore` excludes `.env` and `.env.*` so secrets (DB passwords, API keys) never get committed:

```5:6:.gitignore
# env
.env
.env.*
```

`apps/api/.env.example` and `apps/web/.env.local.example` are committed as **templates**, so a new developer knows which keys to fill in.

---

# Part 2 — Frontend file-by-file

The frontend lives in `apps/web/`. Below are every file that matters, grouped logically.

## 2.1 Project root files

### `apps/web/package.json`

```24:35:apps/web/package.json
  "dependencies": {
    "nanoid": "^5.1.10",
    "next": "16.2.4",
    "next-themes": "^0.4.6",
    "picocolors": "^1.1.1",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "source-map-js": "^1.2.1"
  },
```

**Why each runtime dep?**
- `next`, `react`, `react-dom` — the framework + React itself.
- `next-themes` — the tiny library that handles dark/light mode (writes a class on `<html>` and persists the choice in `localStorage`).
- `nanoid`, `picocolors`, `source-map-js` — pulled in by Next/React internals; not directly imported.

**Devdeps include `tailwindcss` 4 + `@tailwindcss/postcss`** — Tailwind v4 doesn't need a `tailwind.config.js`; everything goes in CSS now.

The dev script:

```7:7:apps/web/package.json
    "dev": "cross-env NEXT_IGNORE_INCORRECT_LOCKFILE=true next dev --webpack",
```

`cross-env` makes setting env vars work on Windows + Mac. `--webpack` forces Next 16 to use webpack instead of Turbopack (because turbopack is still maturing for some setups).

### `apps/web/next.config.mjs`

```7:13:apps/web/next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: __dirname
  }
};
```

Explicitly tells Turbopack: "this is the project root." In a monorepo Next sometimes guesses the wrong root; this fixes it.

### `apps/web/postcss.config.mjs`

```1:5:apps/web/postcss.config.mjs
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

Tells PostCSS to run Tailwind v4 over `globals.css`. Tailwind v4 is a PostCSS plugin (older versions also did this).

### `apps/web/tsconfig.json`

```20:24:apps/web/tsconfig.json
    "paths": {
      "@/*": ["./src/*"]
    }
```

`@/` is an alias for `src/` so we can write `import { Button } from "@/components/ui/button"` instead of `../../../components/ui/button`. Cleaner imports, no broken paths when files move.

### `apps/web/eslint.config.mjs`

Uses Next's bundled rules (`eslint-config-next/core-web-vitals` + `eslint-config-next/typescript`). The new flat config format. We don't override anything, just ignore the build folders.

### `apps/web/AGENTS.md` (and `CLAUDE.md`)

Tiny instructional file to AI coding assistants reminding them this is **Next.js 16** (App Router, breaking changes from older Next). It's not used at runtime — only consumed by AI tooling that respects `AGENTS.md`.

## 2.2 The styling foundation

### `apps/web/src/app/globals.css`

This file does **a lot**. The high-impact pieces:

1. **Tailwind v4 entry + class-based dark mode**:
   ```1:4:apps/web/src/app/globals.css
   @import "tailwindcss";

   /* Class-based dark mode: <html class="dark"> from next-themes */
   @custom-variant dark (&:where(.dark, .dark *));
   ```
   `@custom-variant dark` makes `dark:` utilities trigger when the `<html>` element has the class `dark` — which `next-themes` adds.

2. **Design tokens** as CSS custom properties — both in `:root` (light) and `.dark` (dark). E.g.:
   ```37:46:apps/web/src/app/globals.css
     /* Light-mode surfaces (default) */
     --surface-1: #f8f8fc;
     --surface-2: #ffffff;
     --surface-3: #f1f1f7;
     --surface-overlay: rgba(255, 255, 255, 0.85);
     --border-color: rgba(15, 15, 25, 0.08);
     --border-strong: rgba(15, 15, 25, 0.14);

     /* Foreground */
     --fg: #14141c;
     --fg-muted: #5c5c75;
   ```
   Toggling `.dark` flips them. The body has a 0.3s `background, color` transition so theme-switching is buttery.

3. **Tailwind `@theme` bridge** — re-exposes those tokens as Tailwind utilities so we can write `bg-surface-2` and `text-fg-muted`:
   ```92:118:apps/web/src/app/globals.css
   @theme {
     --font-sans: var(--font-inter), "Inter", ui-sans-serif, system-ui, sans-serif;
     --font-display: var(--font-display-stack), "Plus Jakarta Sans", ui-sans-serif,
       system-ui, sans-serif;
     --font-mono: ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo,
       "Liberation Mono", monospace;

     --color-brand: #6366f1;
     --color-brand-hover: #4f46e5;
     --color-brand-light: #eef2ff;
     --color-brand-soft: rgba(99, 102, 241, 0.12);

     --color-surface-1: var(--surface-1);
     --color-surface-2: var(--surface-2);
     --color-surface-3: var(--surface-3);
   ```

4. **Animation keyframes** — `fadeUp`, `scaleIn`, `slideInRight`, `shimmer`, `bounce-dot`, `rotate-dash`, `toast-progress`, `pulse-soft` — used everywhere in the UI.

5. **`.skeleton` shimmer**, **`.dot-loader`** (three bouncing dots), **`.dashed-rotating`** (file-dropzone hover) — small reusable bits.

6. **`@media (prefers-reduced-motion: reduce)`** at the bottom — accessibility: respect users who turned animations off in their OS.

## 2.3 The root of the React tree

### `apps/web/src/app/layout.tsx`

```6:21:apps/web/src/app/layout.tsx
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap"
});

// Cal Sans isn't on Google Fonts — Plus Jakarta Sans gives the same friendly,
// geometric display feel and is the closest production-ready alternative.
const display = Plus_Jakarta_Sans({
  variable: "--font-display-stack",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap"
});
```

`next/font/google` downloads these fonts at build time and self-hosts them. It returns objects with `.variable` (the CSS variable name) which we set on `<html>`. **Why?** Self-hosted = no extra DNS lookup → faster page load. Also no FOUT (flash of unstyled text) thanks to `display: "swap"`.

```22:50:apps/web/src/app/layout.tsx
export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3000"),
  title: {
    default: "Resume Builder — AI-tailored resumes & cover letters",
    template: "%s · Resume Builder"
  },
  description: ...
```

`metadata.title.template` = `"%s · Resume Builder"` is the spec checklist's "**page title is dynamic per route**". When `/builder/history/page.tsx` exports `metadata: { title: "History" }`, the rendered tab title becomes **"History · Resume Builder"** automatically.

The `<body>` is wrapped in two providers:

```72:80:apps/web/src/app/layout.tsx
      <body className="min-h-full bg-surface-1 text-fg font-sans">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
```

- `ThemeProvider` — gives every component access to `useTheme()`. `attribute="class"` means it sets `class="dark"` on `<html>` (matches our `@custom-variant dark`). `defaultTheme="dark"` is the spec's default. `disableTransitionOnChange` prevents animation jitter when toggling.
- `ToastProvider` — our home-grown toast notifier (`apps/web/src/components/ui/toast.tsx`). Lets any component call `toast.success("Saved")`.

### `apps/web/src/components/theme-provider.tsx`

Tiny wrapper because `next-themes` is a client-only library and `layout.tsx` is server-rendered:

```1:9:apps/web/src/components/theme-provider.tsx
"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ThemeProviderProps } from "next-themes";

export function ThemeProvider({ children, ...props }: React.PropsWithChildren<ThemeProviderProps>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

The `"use client"` directive marks this file as a client component. Without this, Next would try to render `next-themes` on the server and crash because it touches `localStorage`.

### `apps/web/src/components/theme-toggle.tsx`

The sun/moon button:

```7:32:apps/web/src/components/theme-toggle.tsx
export function ThemeToggle() {
  const { theme, setTheme, systemTheme } = useTheme();
  const mounted = useMounted();

  const current = theme === "system" ? systemTheme : theme;
  const next = current === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={mounted ? `Switch to ${next} mode` : "Toggle theme"}
      title={mounted ? `Switch to ${next} mode` : "Loading…"}
      disabled={!mounted}
```

**Why `useMounted()`?** Server-rendered HTML doesn't know the client's theme — if we rendered the icon for "dark" on the server but the user has light mode in `localStorage`, React would scream "hydration mismatch." Solution: render nothing icon-related until we're sure we're on the client. The `useMounted()` hook is built on `useSyncExternalStore` (see `apps/web/src/lib/hooks.ts`).

## 2.4 Helpers (lib/)

### `apps/web/src/lib/cn.ts`

```1:18:apps/web/src/lib/cn.ts
export function cn(
  ...inputs: Array<string | number | false | null | undefined | Record<string, boolean>>
): string {
  const out: string[] = [];
  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === "string" || typeof input === "number") {
      out.push(String(input));
    } else if (typeof input === "object") {
      for (const [key, val] of Object.entries(input)) {
        if (val) out.push(key);
      }
    }
  }
  return out.join(" ");
}
```

A tiny class-name merger. Lets us write:

```ts
cn("px-4", isActive && "bg-blue-500", { "opacity-50": disabled })
// → "px-4 bg-blue-500" (if active and not disabled)
```

**Why not the `clsx` library?** We don't use enough of it to add a dep; eight lines of TypeScript is plenty.

### `apps/web/src/lib/hooks.ts`

```5:13:apps/web/src/lib/hooks.ts
/** Returns true after the component has mounted on the client. SSR-safe. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}
```

`useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` is a React hook for reading values from outside React. Here:
- `subscribe`: never fires (no external changes to track).
- `getSnapshot` (client): always returns `true`.
- `getServerSnapshot`: always returns `false`.

So during SSR `mounted = false`; after hydration on the client `mounted = true`. **Why use this instead of `useEffect(() => setMounted(true), [])`?** The new React 19 ESLint rule `react-hooks/set-state-in-effect` flags the latter. `useSyncExternalStore` is the official way.

```17:42:apps/web/src/lib/hooks.ts
const localStorageListeners = new Set<() => void>();
function notifyLocalStorage() {
  for (const cb of localStorageListeners) cb();
}

export function useLocalStorage(key: string): string | null {
  return useSyncExternalStore(
    (cb) => {
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) cb();
      };
      window.addEventListener("storage", onStorage);
      localStorageListeners.add(cb);
      return () => {
        window.removeEventListener("storage", onStorage);
        localStorageListeners.delete(cb);
      };
    },
    () => globalThis.localStorage?.getItem(key) ?? null,
    () => null
  );
}
```

`useLocalStorage(key)` reactively reads a `localStorage` value. If another tab updates the same key, the `storage` event fires and React re-renders. `setLocalStorage()` (defined just below) writes the value **and** notifies our local listeners so the same tab also re-renders.

**Used in:** `app-shell.tsx`, `builder/page.tsx`, `builder/history/page.tsx`, `builder/settings/page.tsx`. Anywhere we need to know "is this user signed in?"

## 2.5 The UI primitive library (`apps/web/src/components/ui/`)

These are **dumb** building blocks, mostly server-renderable except where they need state. They follow the design system from `globals.css`.

### `icon.tsx`

A custom inline-SVG icon set in the style of Lucide. Each icon is a small React component:

```19:26:apps/web/src/components/ui/icon.tsx
export function Sparkles({ size, ...props }: IconProps) {
  return (
    <svg {...base(size)} {...props}>
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
      <path d="M12 8.5l1.4 2.1L15.5 12l-2.1 1.4L12 15.5l-1.4-2.1L8.5 12l2.1-1.4L12 8.5z" />
    </svg>
  );
}
```

The shared `base(size)` helper sets every defaults: `viewBox="0 0 24 24"`, `stroke="currentColor"`, `strokeWidth: 1.75`, etc. Because they use `currentColor`, an icon takes its color from the parent's CSS color — that's why `<span className="text-[var(--brand-primary)]"><Sparkles /></span>` shows up indigo.

**Why inline SVGs instead of `lucide-react`?** No npm dependency, and we only ship the icons we actually use. Saves ~15kb per page.

### `button.tsx`

The most important primitive. Two variants, three sizes, loading state with a spinner.

```9:25:apps/web/src/components/ui/button.tsx
const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--brand-primary)] text-white shadow-sm hover:bg-[var(--brand-hover)] hover:shadow-[0_8px_24px_-6px_rgba(99,102,241,0.55)] active:scale-[0.97]",
  secondary:
    "bg-surface-2 text-fg border border-[var(--border-color)] hover:bg-surface-3 hover:border-[var(--border-strong)] active:scale-[0.97]",
  outline:
    "bg-transparent text-fg border border-[var(--border-color)] hover:bg-surface-3 hover:border-[var(--border-strong)] active:scale-[0.97]",
  ghost:
    "bg-transparent text-fg-muted hover:text-fg hover:bg-surface-3 active:scale-[0.97]",
  danger:
    "bg-transparent text-fg-muted border border-[var(--border-color)] hover:bg-[rgba(239,68,68,0.08)] hover:text-[var(--error)] hover:border-[rgba(239,68,68,0.4)] active:scale-[0.97]"
};
```

Note `active:scale-[0.97]` — that's the spec's "scale 0.97 on click."

```37:53:apps/web/src/components/ui/button.tsx
export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}) {
  return cn(
    "relative inline-flex select-none items-center justify-center font-medium tracking-tight",
    "transition-[transform,background,box-shadow,color,border-color] duration-150 ease-out",
    "disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-1)]",
```

`buttonClasses` returns the className string. We pull it out into a helper so a sibling component can reuse it…

### `link-button.tsx`

```20:38:apps/web/src/components/ui/link-button.tsx
export function LinkButton({
  variant = "primary",
  size = "md",
  fullWidth,
  leadingIcon,
  trailingIcon,
  className,
  children,
  ...rest
}: LinkButtonProps) {
  return (
    <Link
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...rest}
    >
```

…so `<LinkButton href="/builder">Open builder</LinkButton>` looks identical to `<Button>` but renders an `<a>` (correct semantics for navigation). Wrapping a `<Link>` inside a `<Button>` would produce invalid HTML (`<button><a></a></button>`).

### `card.tsx`

```17:34:apps/web/src/components/ui/card.tsx
export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, interactive, accent, children, ...rest },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn(
        "relative rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-2 p-6 shadow-[var(--shadow-sm)]",
        "transition-all duration-200 ease-out",
        interactive &&
          "hover:-translate-y-0.5 hover:border-[rgba(99,102,241,0.4)] hover:shadow-[var(--shadow-md)]",
        accent &&
          [
            "before:pointer-events-none before:absolute before:left-4 before:right-4 before:top-0 before:h-[2px] before:rounded-b-full",
            accentBorder[accent]
          ].join(" "),
```

Encodes the spec exactly: `bg-surface-2`, `border-color`, `radius-lg`, `padding 24px (= p-6)`, `shadow-sm`, hover → border indigo + lift + bigger shadow. The `accent` prop adds a thin colored top-border via a `::before` pseudo-element.

`CardHeader`, `CardTitle`, `CardDescription`, `CardContent` are tiny styled wrappers used together for consistent spacing.

### `input.tsx`

The reusable text field — with floating-style label, focus glow, error mode, password eye toggle, and an icon slot.

```49:69:apps/web/src/components/ui/input.tsx
      <div
        className={cn(
          "group flex h-11 w-full items-center gap-2 rounded-[var(--radius-lg)] border bg-surface-2 px-3",
          "transition-[border-color,box-shadow] duration-150",
          "focus-within:border-[var(--brand-primary)] focus-within:shadow-[var(--shadow-glow)]",
          hasError
            ? "border-[var(--error)] focus-within:border-[var(--error)] focus-within:shadow-[0_0_0_4px_rgba(239,68,68,0.18)]"
            : "border-[var(--border-color)] hover:border-[var(--border-strong)]"
        )}
      >
        {leadingIcon ? (
          <span className="flex shrink-0 text-fg-subtle group-focus-within:text-[var(--brand-primary)]">
            {leadingIcon}
          </span>
        ) : null}

        <input
          ref={ref}
          id={id}
          type={effectiveType}
          placeholder={placeholder}
          aria-invalid={hasError || undefined}
```

`focus-within:` is the magic: it applies the glow to the **wrapper** when the inner `<input>` is focused. That's how the icon also turns indigo on focus.

For password fields, an eye button toggles `effectiveType` between `"password"` and `"text"`. Accessibility-friendly via `aria-label`.

### `textarea.tsx`

Same idea but wraps a `<textarea>`. Adds an optional `showCounter` (e.g., the JD textarea on `/builder` shows "356 / 0 chars" — though `maxCounter` is unused).

### `badge.tsx`

A small status pill. Six tones (`default`, `success`, `warning`, `error`, `info`, `brand`) with optional dot:

```51:60:apps/web/src/components/ui/badge.tsx
export function Badge({
  tone = "default",
  withDot = false,
  className,
  children,
  ...rest
}: BadgeProps) {
  const t = toneClasses[tone];
  return (
    <span
      className={cn(
```

Used by the History page (status column), the ATS verdict, the steps in the Builder, etc.

### `skeleton.tsx`

Three lines. The animation comes from the `.skeleton` class in `globals.css`.

### `empty-state.tsx`

The "no data yet" pattern. Renders a centered icon + heading + description + action buttons. Used in the History page when the user has no saved resumes, and in the Builder result column before generation.

### `modal.tsx`

A tiny ARIA-correct modal:

```37:50:apps/web/src/components/ui/modal.tsx
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
```

When opened it: locks page scroll, listens for `Escape`, and on close restores both. The cleanup function (returned from `useEffect`) is critical — without it, if the user navigates away while the modal is open the body would stay un-scrollable forever.

The backdrop has `bg-black/55 backdrop-blur-sm` (the spec's "**all modals have backdrop blur**") and `animate-fade-in`; the inner card has `animate-scale-in` (the "smooth open/close animation").

### `toast.tsx`

Our home-grown toast system. Two pieces:

1. `<ToastProvider>` mounted in the root layout supplies a context with `show`, `success`, `error`, `info`.
2. `useToast()` reads the context anywhere.

```68:79:apps/web/src/components/ui/toast.tsx
  const dismiss = useCallback((id: string) => {
    setItems((cur) => cur.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (toast: ToastInput) => {
      const id = Math.random().toString(36).slice(2, 10);
      setItems((cur) => [...cur, { id, tone: "info", ...toast }]);
      window.setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );
```

Each toast lives 4 seconds. Visually: slides in from top-right (`animate-slide-in-right`), has a colored left border (`success/error/warning/info`), and a tiny progress bar (`.toast-progress` in CSS) that scales from 1 → 0 over the 4 seconds.

### `file-dropzone.tsx`

Drag-and-drop upload area with the spec's hover animation:

```117:133:apps/web/src/components/ui/file-dropzone.tsx
        <label
          htmlFor={id}
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);
          }}
          onDrop={onDrop}
```

When `isDragging` is true, we apply the `dashed-rotating` class (defined in `globals.css`) which animates the dashed border. Real PDF validation is done locally before bothering the API:

```30:41:apps/web/src/components/ui/file-dropzone.tsx
  const validate = useCallback(
    (f: File): string | null => {
      if (accept && !f.type.match(accept.replace("/", "\\/"))) {
        if (accept === "application/pdf" && f.type !== "application/pdf") {
          return "Only PDF files are supported.";
        }
      }
      if (f.size > maxSizeMb * 1024 * 1024) {
        return `File too large. Max ${maxSizeMb} MB.`;
      }
      return null;
    },
    [accept, maxSizeMb]
  );
```

If a file is already attached, we render a different UI (file name, size, X-button to remove) — see lines 67-90.

### `stats-card.tsx`

The dashboard stat block. Receives `label`, `value` (a `ReactNode`, so we can pass a `<Skeleton />` while loading), `icon`, `accent`, optional `trend`.

```43:71:apps/web/src/components/ui/stats-card.tsx
    <div
      className={cn(
        "relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-color)] bg-surface-2 p-5 shadow-[var(--shadow-sm)] transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-[rgba(99,102,241,0.4)] hover:shadow-[var(--shadow-md)]",
        "before:absolute before:left-4 before:right-4 before:top-0 before:h-[2px] before:rounded-b-full",
        accentBorder[accent]
      )}
    >
      <div className="flex items-start justify-between">
        <div
          className={cn(
            "flex size-10 items-center justify-center rounded-[var(--radius-md)]",
            accentBg[accent]
          )}
        >
          {icon}
        </div>
```

Big number in display font, label in muted gray, trend pill on the right with up/down arrow.

### `progress-steps.tsx`

The spec's "Ingestion progress" pattern adapted to our 5 generation steps. Two pieces of state:
- `tickProgress` — driven by a `setInterval` that animates 0 → 95% over `durationMs`.
- The displayed percent is a derived value: `!active ? 0 : done ? 100 : tickProgress`.

```31:48:apps/web/src/components/ui/progress-steps.tsx
  useEffect(() => {
    if (!active || done) {
      startRef.current = null;
      return;
    }
    startRef.current = Date.now();
    const id = window.setInterval(() => {
      const start = startRef.current;
      if (start == null) return;
      const elapsed = Date.now() - start;
      setTickProgress(Math.min(95, (elapsed / durationMs) * 100));
    }, 120);
    return () => {
      window.clearInterval(id);
    };
  }, [active, done, durationMs]);
```

Note the cleanup function `clearInterval` — without it the timer would keep running after we navigate away.

```51:58:apps/web/src/components/ui/progress-steps.tsx
  // Derive the displayed progress from props (no setState needed).
  const progress = !active ? 0 : done ? 100 : tickProgress;
  const stepCount = steps.length;
  const stepProgress = (progress / 100) * stepCount;
  const currentIdx = Math.min(stepCount - 1, Math.floor(stepProgress));
```

Each step shows a green check (done), a spinner (active), or a number (pending). Plus an ETA "~7s left" computed from the remaining percent.

### `auth-shell.tsx`

The shared shell for sign-in / sign-up. Adds the gradient mesh background (using the `.bg-mesh` class + two blurred radial blobs as decorative siblings), the small logo at the top, the white card with `animate-fade-up`, and the optional footer.

### `password-strength.tsx`

A tiny scoring function plus a 3-segment bar:

```5:19:apps/web/src/components/ui/password-strength.tsx
export function scorePassword(value: string): Strength {
  if (!value) return "empty";
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  if (score <= 2) return "weak";
  if (score <= 3) return "fair";
  return "strong";
}
```

5 conditions → 0-5 score → one of `weak / fair / strong / empty`. Each strength colors the bar and the message.

## 2.6 Layout components (`apps/web/src/components/layout/`)

### `app-shell.tsx` — the protected-routes guard

This wrapper does **three things** and is used by `app/builder/layout.tsx`:

1. **Auth gate**: redirect to `/sign-in` if no userId in `localStorage`.
2. **Render the sidebar + topbar + main content**.
3. **Sign-out confirmation modal**.

```22:40:apps/web/src/components/layout/app-shell.tsx
export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const mounted = useMounted();
  const userId = useLocalStorage(USER_KEY);
  const email = useLocalStorage(EMAIL_KEY);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  // Redirect to sign-in if not authed (effect contains only side-effects).
  useEffect(() => {
    if (mounted && userId === null) {
      router.replace("/sign-in");
    }
  }, [mounted, userId, router]);

  const confirmSignOut = () => {
    setLocalStorage(USER_KEY, null);
    setLocalStorage(EMAIL_KEY, null);
    router.push("/");
  };
```

**Analogy:** the `AppShell` is the **bouncer at a private club** — it checks your ID (`userId` in localStorage) at the door. If you don't have one it sends you back to the queue (`/sign-in`). If you do, it lets you in and shows you the floor plan (sidebar) and overhead signage (topbar).

```42:50:apps/web/src/components/layout/app-shell.tsx
  if (!mounted || !userId) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface-1">
        <div className="dot-loader text-[var(--brand-primary)]">
          <span /> <span /> <span />
        </div>
      </div>
    );
  }
```

While the auth check runs (or the redirect is pending), we show the bouncing-dots loader instead of a blank screen. This eliminates the "white flash before redirect" people hate.

### `sidebar.tsx`

Three blocks: brand logo at top, a list of nav items in the middle, a user card at the bottom.

The **active pill** uses CSS only (no Framer Motion):

```108:127:apps/web/src/components/layout/sidebar.tsx
                  <Link
                    href={item.href}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-[var(--brand-soft)] text-[var(--brand-primary)] font-medium"
                        : "text-fg-muted hover:bg-surface-3 hover:text-fg"
                    )}
                  >
                    <span
                      className={cn(
                        "flex shrink-0 transition-transform duration-200",
                        active
                          ? "text-[var(--brand-primary)]"
                          : "group-hover:rotate-[8deg]"
                      )}
                    >
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                    {active ? (
                      <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-r-full bg-[var(--brand-primary)]" />
                    ) : null}
                  </Link>
```

`group-hover:rotate-[8deg]` — the icon nudges 8 degrees on hover, exactly per the spec's "icon rotates 10deg on hover" (we used 8 because it feels less cartoonish).

Mobile: the sidebar slides in from the left when `open=true`, dimming the page with a backdrop. On `md:` (768px+) it's permanently visible.

### `topbar.tsx`

Sticky header with breadcrumb (left), search bar with **⌘K** shortcut (right-of-center), notification bell, theme toggle, avatar dropdown.

The ⌘K shortcut:

```45:56:apps/web/src/components/layout/topbar.tsx
  // ⌘K / Ctrl+K to focus the search bar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
```

`e.metaKey` is Cmd (Mac), `e.ctrlKey` is Ctrl (Windows). The cleanup function removes the listener on unmount — otherwise if the user navigated to the landing page the listener would still hijack their keyboard.

The avatar dropdown closes on outside-click (lines 58-66) — same `useEffect` + cleanup pattern.

The **breadcrumb** is built from the path:

```32:42:apps/web/src/components/layout/topbar.tsx
  const pathname = usePathname() ?? "/builder";
  const segments = pathname
    .split("/")
    .filter(Boolean);
  const crumbs = segments.map((seg, i) => {
    const href = "/" + segments.slice(0, i + 1).join("/");
    const label = titles[href] ?? seg.replace(/-/g, " ");
    return { href, label };
  });
```

For `/builder/history`, segments → `["builder", "history"]` → crumbs → `[{href:"/builder", label:"Builder"}, {href:"/builder/history", label:"History"}]`.

### `page-header.tsx`

Just a presentational component for consistent page tops (title in display font + description + actions on the right). Reused on every dashboard page.

## 2.7 Pages — every route

### `app/page.tsx` — the landing page

A server component (no `"use client"`). Uses `bg-mesh`, decorative blobs, a hero with gradient text, the call-to-action buttons (`LinkButton`), then a 4-column feature grid built from `FeatureCard` (a small inline component), and a fake-resume preview card.

Why a server component? Faster TTFB, smaller JS bundle, better SEO. There's no interactivity that needs JS until the user clicks a link.

### `app/sign-in/page.tsx` and `app/sign-up/page.tsx`

Both use `<AuthShell>` for the gradient mesh background and small logo. They share the same flow:

```28:50:apps/web/src/app/sign-in/page.tsx
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!emailValid || !passwordValid) return;

    setLoading(true);
    setSubmitError(null);
    try {
      const res = await fetch(`${API_BASE}/v1/auth/signin`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error ?? `Sign in failed (${res.status})`);
      localStorage.setItem("rcb_user_id", json.userId);
      localStorage.setItem("rcb_user_email", email);
      toast.success("Welcome back");
      router.push("/builder");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign in failed";
      setSubmitError(msg);
    } finally {
      setLoading(false);
    }
  }
```

Line by line:

- `e.preventDefault()` — stops the browser's default form-submit (which would reload the page).
- `setTouched(...)` — marks both fields as touched so validation errors will display even if the user never blurred them.
- Returns early if validation failed.
- `setLoading(true)` — disables the button + shows the spinner.
- `fetch(...)` — sends `{ email, password }` as JSON to the backend.
- If the response status isn't 2xx, throw with the server's error message.
- On success: stash the userId + email in `localStorage`, show a success toast, navigate to `/builder` via `router.push`.
- The `finally` block always runs `setLoading(false)` — even if an error was thrown.

**`useState` for form fields:** `email`, `password`, `touched.email`, `touched.password`, `loading`, `submitError`. This is the only state the component needs.

**Inline validation** uses derived booleans:

```20:27:apps/web/src/app/sign-in/page.tsx
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const passwordValid = password.length >= 1;

  const emailError = touched.email && !emailValid ? "Enter a valid email." : null;
  const passwordError =
    touched.password && !passwordValid ? "Password is required." : null;
```

Errors only show **after** the user has touched the field (the spec's "show inline on blur"). The `Input` component receives `error={emailError}` and renders the red border + caret-circle icon + message.

Sign-up additionally has the password-strength meter (`<PasswordStrength value={password} />`) and a Terms checkbox that disables submit until checked:

```151:159:apps/web/src/app/sign-up/page.tsx
        <Button
          type="submit"
          loading={loading}
          disabled={!agree}
          fullWidth
          size="lg"
        >
          Create account
        </Button>
```

### `app/builder/layout.tsx` — the protected layout

Just three lines of meaningful work:

```12:14:apps/web/src/app/builder/layout.tsx
export default function BuilderLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
```

It exports `metadata.title.template = "%s · Resume Builder"` so deeper pages get nice titles. It wraps every child in `<AppShell>` — that's the auth gate. Because of how Next.js layouts compose, **every** route under `/builder/*` is automatically protected.

### `app/builder/page.tsx` — the main builder dashboard

This is the largest file (~530 lines). It's the **heart of the app**. Top of the file:

```9:24:apps/web/src/app/builder/page.tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { ProgressSteps } from "@/components/ui/progress-steps";
import { StatsCard } from "@/components/ui/stats-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/layout/page-header";
import { useToast } from "@/components/ui/toast";
```

Note how every component lives behind a clean import — that's the design system paying off.

State variables (lines 73-95):

| State | Type | Purpose |
|---|---|---|
| `userId` | `string \| null` (from `useLocalStorage`) | identifies the user (sent in `x-user-id` header) |
| `jobDescription` | `string` | what the user types |
| `jdTouched` | `boolean` | toggle inline validation after blur |
| `pdfFile` | `File \| null` | selected PDF |
| `loading` | `boolean` | "request in flight" |
| `done` | `boolean` | "request finished successfully" — drives the progress bar to 100% |
| `error` | `string \| null` | inline error message |
| `resume / coverLetter / ats` | result types from the API | populate the right column |
| `extractedChars` | `number` | how many chars were pulled from the PDF |
| `history` | `SavedResume[] \| null` | drives the stats cards |
| `saving / saved` | `boolean` | "save to history" UI state |
| `resetOpen` | `boolean` | reset-confirmation modal |

```76:80:apps/web/src/app/builder/page.tsx
  const [jobDescription, setJobDescription] = useState(DEFAULT_JD);
  const [jdTouched, setJdTouched] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
```

Derived values (Part 5 explains the technique):

```95:97:apps/web/src/app/builder/page.tsx
  const jdLength = jobDescription.trim().length;
  const jdError = jdTouched && jdLength < 20 ? "At least 20 characters." : null;
  const canRun = jdLength >= 20 && Boolean(pdfFile) && !loading;
```

`canRun` is true only when JD is long enough, a file is selected, and we're not already running. The Generate button is `disabled={!canRun}`.

The stats memo:

```99:108:apps/web/src/app/builder/page.tsx
  const stats = useMemo(() => {
    const total = history?.length ?? 0;
    const scored = history?.filter((r) => typeof r.atsScore === "number") ?? [];
    const avg =
      scored.length > 0
        ? Math.round(
            scored.reduce((acc, r) => acc + (r.atsScore ?? 0), 0) / scored.length
          )
        : null;
    const last = history?.[0]?.createdAt ?? null;
    return { total, avg, cover: total, last };
  }, [history]);
```

`useMemo(fn, [history])` only recomputes when `history` changes. **Why?** Without it, every keystroke in the JD textarea would recalculate the average — pointless work. With memoization React reuses the previous result.

The two key event handlers:

**`onGenerate`** (the Generate button):

```110:151:apps/web/src/app/builder/page.tsx
  const onGenerate = useCallback(async () => {
    if (!userId || !pdfFile) return;
    if (jdLength < 20) {
      setJdTouched(true);
      return;
    }

    setLoading(true);
    setDone(false);
    setError(null);
    setResume(null);
    setCoverLetter(null);
    setAts(null);
    setSaved(false);

    try {
      const form = new FormData();
      form.append("jobDescription", jobDescription);
      form.append("resumePdf", pdfFile);

      const res = await fetch(`${API_BASE}/v1/builder/generate-pdf`, {
        method: "POST",
        headers: { "x-user-id": userId },
        body: form
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error ?? `Request failed: ${res.status}`);

      setResume(json.resume as ResumeArtifact);
      setCoverLetter(json.coverLetter as string);
      setAts(json.ats as AtsResult);
      setExtractedChars(Number(json.extractedChars ?? 0));
      setDone(true);
      toast.success("Resume tailored", "Scroll right to see your results.");
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
```

**Key things to notice:**
- `FormData` + omit `Content-Type` header. The browser sets it to `multipart/form-data; boundary=…` automatically — that's needed for file uploads.
- We only set `x-user-id` (no `Content-Type`).
- On success: `setLoading(false)` (in `finally`), `setDone(true)` (so ProgressSteps fills to 100%), populate the result states (which causes a re-render and the stagger-animated panels appear).
- 80ms after success we smooth-scroll to the results row — this is a tiny UX touch most "amateur" UIs miss.

**`onSave`** (Save to history):

```153:181:apps/web/src/app/builder/page.tsx
  const onSave = useCallback(async () => {
    if (!userId || !resume || !coverLetter || !pdfFile) return;
    setSaving(true);
    try {
      const experience =
        `Imported from PDF: ${pdfFile.name}` +
        (extractedChars
          ? ` (${extractedChars.toLocaleString()} chars extracted)`
          : "") +
        " — used as base for tailoring.";
      const res = await fetch(`${API_BASE}/v1/resumes`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-user-id": userId
        },
        body: JSON.stringify({
          jobDescription,
          experience,
          resume,
          coverLetter,
          atsScore: ats?.score,
          atsFeedback: ats ?? null
        })
      });
```

Sends a JSON body matching the backend's Zod schema. After success, `setSaved(true)` — the Save button changes from "Save to history" to "Saved!" with a checkmark icon, and the next history fetch will pick up the new row.

**The `useEffect` that loads stats:**

```87:95:apps/web/src/app/builder/page.tsx
  // Fetch user's history → drives stats cards
  useEffect(() => {
    if (!userId) return;
    fetch(`${API_BASE}/v1/resumes`, { headers: { "x-user-id": userId } })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((j) => setHistory((j?.items as SavedResume[]) ?? []))
      .catch(() => setHistory([]));
  }, [userId, saved]);
```

Runs once when `userId` is known, and again every time `saved` flips (so newly-saved resumes show up in the stats immediately). The dependency array `[userId, saved]` is critical — without `saved`, the stats would never refresh.

**Three internal sub-components** at the bottom of the file:
- `AtsCard` — score ring (SVG), strengths, gaps, suggested edits.
- `ResumeCard` — summary, bullets, skills, "Save to history" button.
- `CoverLetterCard` — copy-to-clipboard button + the cover-letter text in a monospace block.

`ScoreRing` is a tiny SVG component that draws a partial circle whose `strokeDasharray` is computed from the score — it animates because the SVG attribute is given a CSS transition.

### `app/builder/history/page.tsx`

Reads the user's saved resumes and displays them in a real table.

```30:43:apps/web/src/app/builder/history/page.tsx
  const [items, setItems] = useState<SavedResume[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const userId = useLocalStorage("rcb_user_id");

  useEffect(() => {
    if (!userId) return;
    fetch(`${API_BASE}/v1/resumes`, { headers: { "x-user-id": userId } })
      .then(async (r) => {
        if (!r.ok) throw new Error(`Failed: ${r.status}`);
        return (await r.json()) as { items: SavedResume[] };
      })
      .then((j) => setItems(j.items))
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load history"));
  }, [userId]);
```

Three render branches:
- `error` → red error card.
- `items === null` → `<HistorySkeleton />` (4 fake rows pulsing).
- `items.length === 0` → `<EmptyState>` with a CTA back to the builder.
- otherwise → `<HistoryTable items={items} />`.

The table on desktop uses uppercase headers + hover row + status badges, exactly per the spec's "Tables" section. On mobile (< 768px) it collapses to a simple `<ul>` of cards.

### `app/builder/settings/page.tsx`

Profile (read-only), theme picker (3 cards: light/dark/system, the active one shows the indigo glow ring), and a "Sign out" button that opens the same confirmation modal pattern.

### `app/not-found.tsx`

Shown for any URL that doesn't match a route. Server component (no JS needed). Big "404" + a fun icon (Compass) + two action buttons.

---

# Part 3 — Backend file-by-file

The backend is small and **deliberately simple**. There's only one endpoint file (`app.ts`), one DB helper (`db.ts`), one server bootstrap (`server.ts`), one service (`services/ai.ts`), and tests (`app.test.ts`).

## 3.1 `apps/api/package.json`

Notable runtime deps and **why**:

```20:31:apps/api/package.json
  "dependencies": {
    "@app/shared": "file:../../packages/shared",
    "@prisma/client": "^6.19.3",
    "@types/multer": "^2.1.0",
    "bcryptjs": "^3.0.3",
    "cors": "^2.8.5",
    "dotenv": "^16.6.1",
    "express": "^4.21.2",
    "multer": "^2.1.1",
    "pdf.js-extract": "^1.0.1",
    "prisma": "^6.19.3",
    "zod": "^4.1.5"
  },
```

- `express` — HTTP server.
- `cors` — middleware to set CORS headers so the browser at `:3000` can call us at `:4000`.
- `dotenv` — load `.env` into `process.env`.
- `bcryptjs` — password hashing (pure-JS implementation; no native compile step).
- `multer` — middleware that parses `multipart/form-data` (a.k.a. file uploads).
- `pdf.js-extract` — extract text from PDFs.
- `prisma` + `@prisma/client` — Postgres ORM.
- `zod` — runtime input validation.
- `@app/shared` — our shared Zod schemas.

## 3.2 `apps/api/src/server.ts` — the bootstrap

Already shown in Part 1.5. The split between `server.ts` (listens on a port) and `app.ts` (`createApp()` returns an Express instance) is so the **tests can build the app without binding to port 4000**:

```24:35:apps/api/src/app.test.ts
describe("API", () => {
  it("generates a resume", async () => {
    const app = createApp();
    const { status, json } = await postJson(app, "/v1/resume/generate", {
      jobDescription: "We need a Next.js developer with React, Node, and API experience. Build UI and integrate services.",
      experience: "Built full-stack apps with Next.js, React, Node/Express. Shipped features and improved performance.",
      tone: "professional"
    });
    expect(status).toBe(200);
```

The test calls `createApp()`, then `app.listen(0)` which asks the OS for a free port — so multiple tests can run in parallel without colliding. This is a standard, professional pattern.

## 3.3 `apps/api/src/app.ts` — every route, in order

Top of the file:

```17:22:apps/api/src/app.ts
export function createApp() {
  const app = express();

  const corsOrigin = process.env.CORS_ORIGIN;
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
  app.use(express.json({ limit: "2mb" }));
```

- `express()` creates the application.
- `app.use(cors(...))` registers CORS middleware globally — it runs before every route.
- `app.use(express.json({ limit: "2mb" }))` — parses JSON request bodies and rejects anything bigger than 2 MB. We pick 2 MB because saved resumes are small JSON documents.

> **Analogy for `app.use(...)`.** Middleware is a security checkpoint at the airport. Every passenger (request) walks through every checkpoint in order before reaching their gate (route handler). `cors` is the friendly gate agent who hands you a sticker; `express.json` is the X-ray that opens your bag (the JSON body) so the gate can read it.

### Routes

#### `GET /health`

```24:26:apps/api/src/app.ts
  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
```

A liveness probe. `_req` underscore = "we know we're not using this argument." Smoke-tested above with `curl http://localhost:4000/health` → `{"ok":true}`.

#### `POST /v1/resume/generate`

Plain JSON in, resume artifact out. Validates the body with the **shared Zod schema**:

```28:38:apps/api/src/app.ts
  app.post("/v1/resume/generate", async (req, res) => {
    const parsed = GenerateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten() });
    }

    const ai = createAiClient();
    const resume = await ai.generateResume(parsed.data);
    const response = GenerateResumeResponseSchema.parse({ resume });
    res.json(response);
  });
```

- `safeParse` returns `{ success: false, error }` instead of throwing — cleaner control flow than try/catch.
- `parsed.error.flatten()` turns the Zod error into a flat object the frontend can render.
- We call the AI service, then validate the **response** too (`GenerateResumeResponseSchema.parse(...)`) before returning. This is "defense in depth" — even if the AI returns garbage, we never send invalid JSON to clients.

#### `POST /v1/cover-letter/generate`

Same pattern, different output schema. Lines 40-50.

#### `POST /v1/ats/score`

Validates inline (not from the shared package because the body is `{ jobDescription, resumeText }` — pure text, no PDF). Lines 52-66.

#### `POST /v1/ats/score-pdf` and `POST /v1/builder/generate-pdf` — file uploads

```68:71:apps/api/src/app.ts
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB
  });
```

`multer.memoryStorage()` keeps the uploaded file as a `Buffer` in RAM (we don't write it to disk). Limit is 10 MB.

```73:84:apps/api/src/app.ts
  app.post("/v1/ats/score-pdf", upload.single("resumePdf"), async (req, res) => {
    const jobDescription = String(req.body?.jobDescription ?? "");
    if (jobDescription.trim().length < 20) {
      return res.status(400).json({ error: "jobDescription must be at least 20 characters" });
    }
    if (!req.file) {
      return res.status(400).json({ error: "Missing resumePdf file" });
    }
    if (req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ error: "resumePdf must be a PDF" });
    }
```

`upload.single("resumePdf")` is **route-level middleware**. It runs before the handler, parses the multipart body, populates `req.file` with the buffer + `req.body` with text fields. Then we manually validate.

```85:91:apps/api/src/app.ts
    const pdfExtract = new PDFExtract();
    const data = await pdfExtract.extractBuffer(req.file.buffer, {});
    const resumeText = (data.pages ?? [])
      .flatMap((p) => p.content ?? [])
      .map((c) => c.str ?? "")
      .join("\n")
      .trim();
```

`pdf.js-extract` returns a tree of pages → content items → strings. We flatten that into one big string. Newlines preserve some structure for keyword matching.

`/v1/builder/generate-pdf` is similar but additionally calls all three AI methods in sequence (lines 121-124) and returns everything in one response.

#### `POST /v1/auth/signup`

```134:154:apps/api/src/app.ts
  app.post("/v1/auth/signup", async (req, res) => {
    const BodySchema = z.object({
      email: z.string().email(),
      password: z.string().min(8).max(72)
    });
    const parsed = BodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    if (existing) return res.status(409).json({ error: "Email already in use" });

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const user = await prisma.user.create({
      data: {
        email: parsed.data.email.toLowerCase(),
        passwordHash
      }
    });

    res.status(201).json({ userId: user.id });
  });
```

Step by step:

1. **Validate body** with Zod: email must be a real email, password must be 8-72 chars (bcrypt's max).
2. **Check uniqueness** — return `409 Conflict` if the email is taken.
3. **Hash the password** with bcrypt at cost factor 10 (~10ms; balances security vs. responsiveness). We **never** store the plaintext password.
4. **Create user** in Postgres via Prisma.
5. **Return userId** with `201 Created`.

#### `POST /v1/auth/signin`

```156:171:apps/api/src/app.ts
  app.post("/v1/auth/signin", async (req, res) => {
    const BodySchema = z.object({
      email: z.string().email(),
      password: z.string().min(1).max(72)
    });
    const parsed = BodySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
    if (!user) return res.status(401).json({ error: "Invalid email or password" });

    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });

    res.json({ userId: user.id });
  });
```

Note `"Invalid email or password"` is the **exact same** message in both branches (no user / wrong password). That's a deliberate security choice: we don't want to leak which emails exist in our DB. (Otherwise an attacker could enumerate users.)

`bcrypt.compare` rehashes the candidate password with the salt embedded in the stored hash and compares — no plaintext ever decrypted.

#### `GET /v1/resumes` and `POST /v1/resumes`

```174:184:apps/api/src/app.ts
  // Minimal per-user persistence (frontend sends x-user-id)
  app.get("/v1/resumes", async (req, res) => {
    const userId = req.header("x-user-id");
    if (!userId) return res.status(401).json({ error: "Missing x-user-id" });

    const items = await prisma.resume.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 25
    });
    res.json({ items });
  });
```

The "auth" here is the simplest thing that could possibly work: the frontend sends `x-user-id: <cuid>` header, the server scopes the query by that ID. **No JWT, no sessions** — that's a deliberate v1 simplification (see the trade-offs in Part 7).

`POST /v1/resumes` (lines 186-219) accepts the generated artifact and saves it. The Zod schema mirrors the Prisma model's fields. Note the careful handling of `atsFeedback`:

```208:215:apps/api/src/app.ts
        atsFeedback:
          parsed.data.atsFeedback === undefined
            ? undefined
            : parsed.data.atsFeedback === null
              ? Prisma.JsonNull
              : (parsed.data.atsFeedback as Prisma.InputJsonValue)
```

Prisma's `Json?` columns need `undefined` for "don't write", `Prisma.JsonNull` for "write `null`", and a plain JSON value otherwise. Forgetting this turns a `null` into a string `"null"` in the DB — a classic Prisma footgun.

## 3.4 `apps/api/src/db.ts` — the Prisma singleton

```1:14:apps/api/src/db.ts
import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") globalThis.__prisma = prisma;
```

Why the `globalThis.__prisma` dance? In dev, `tsx watch` re-imports modules on every file change. Without the singleton, you'd create a brand-new `PrismaClient` (and a new connection pool) every time, eventually exhausting Postgres connections. In production, Node imports a module exactly once, so this guard is harmless.

## 3.5 `apps/api/prisma/schema.prisma` — the database schema

```10:36:apps/api/prisma/schema.prisma
model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  createdAt DateTime @default(now())

  resumes   Resume[]
}

model Resume {
  id             String   @id @default(cuid())
  userId         String
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  jobDescription String
  experience     String

  resumeJson     Json
  coverLetter    String
  atsScore       Int?
  atsFeedback    Json?

  User           User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, createdAt(sort: Desc)])
}
```

**Walkthrough:**
- `id String @id @default(cuid())` — unique IDs are CUIDs (collision-resistant 25-char strings, faster than UUIDs to generate).
- `email String @unique` — the DB enforces uniqueness; if two users try the same email, the second insert fails. Defense in depth alongside our app-level check.
- `passwordHash String` — never the password itself.
- `resumes Resume[]` (relation) — Prisma generates a `user.resumes` accessor on the User type.
- `Resume.userId String` + `User User @relation(...)` — the foreign key.
- `onDelete: Cascade` — if a User is deleted, all their Resumes go too. (The app doesn't have user-deletion yet, but this is correct schema hygiene.)
- `@@index([userId, createdAt(sort: Desc)])` — composite index on (userId, createdAt DESC). The history endpoint orders by `createdAt desc` filtered by `userId` — this index makes that query O(log n) instead of O(n).

## 3.6 `apps/api/src/services/ai.ts` — the "AI" service

This file is **a deterministic mock that pretends to be an LLM**. The real shape:

```5:14:apps/api/src/services/ai.ts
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
```

It defines an **interface** so we could swap in an `openAiClient()` later without touching `app.ts`. Right now the only implementation is `mockClient()`:

```65:80:apps/api/src/services/ai.ts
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
```

`extractKeywords` (lines 16-57) lowercases the JD, removes punctuation, drops short words and stop-words like `the`, `and`, `or`, then takes the top 12 by frequency. The "score" is the percent of those keywords that appear in the resume text. It's a **real** keyword-coverage metric — not random — which is why the demo feels useful even without an LLM.

```116:119:apps/api/src/services/ai.ts
export function createAiClient(): AiClient {
  // v1: mock only (tests + local dev). Next step: add OpenAI/Anthropic adapters.
  return mockClient();
}
```

The `// v1: mock only` comment plus `AI_PROVIDER=mock` in `.env.example` tell future-you exactly where to plug in a real LLM (probably with an `if (process.env.AI_PROVIDER === "openai") return openAiClient();`).

## 3.7 `apps/api/src/app.test.ts` — the integration tests

5 tests, all green (`npm test -w @app/api` reports `Tests 5 passed (5)`). The interesting helper:

```4:21:apps/api/src/app.test.ts
async function postJson(app: ReturnType<typeof createApp>, path: string, body: unknown) {
  const server = app.listen(0);
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No address");
  const url = `http://127.0.0.1:${address.port}${path}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    const json = (await res.json()) as any;
    return { status: res.status, json };
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}
```

`app.listen(0)` lets the OS pick a free port — every test can run independently. The `finally` block always closes the server even if the test fails.

The tests cover:
1. happy-path resume generation
2. happy-path ATS scoring
3. auth requirement on `/v1/resumes` (no header → 401)
4. PDF endpoint rejecting requests with no file (400)
5. Builder PDF endpoint rejecting requests with no file (400)

We do **not** test the database (would need a real Postgres). That's a deliberate trade-off: we cover routing + validation + service logic, not Prisma's correctness (which Prisma itself tests).

---

# Part 4 — Full data-flow scenarios

## 4.1 Scenario A — User registration

User clicks "Get started" on `/`, lands on `/sign-up`, types "alex@x.com" + "Sup3rSecret!" + checks the ToS, clicks "Create account."

| # | Layer | File | Lines | What happens |
|---|---|---|---|---|
| 1 | Browser | `app/sign-up/page.tsx` | 4-46 | The `useState` hooks track form fields. As the user types, React re-renders. |
| 2 | Browser | `app/sign-up/page.tsx` | 28-32 | `onSubmit` runs `e.preventDefault()`, marks all fields touched, validates derived booleans. |
| 3 | Browser | `app/sign-up/page.tsx` | 51-58 | `fetch("/v1/auth/signup", { method: "POST", body: JSON({email, password}) })` |
| 4 | Network | — | — | HTTP request hits Express on port 4000. |
| 5 | Backend | `apps/api/src/app.ts` | 21-22 | Middleware: CORS preflight handled, JSON body parsed. |
| 6 | Backend | `apps/api/src/app.ts` | 134-140 | Zod validates email + password length. |
| 7 | Backend | `apps/api/src/app.ts` | 142-143 | `prisma.user.findUnique` checks if email exists → 409 if so. |
| 8 | Backend | `apps/api/src/app.ts` | 145 | `bcrypt.hash(password, 10)` — generates salt + hashes, ~10ms. |
| 9 | Backend (Prisma) | `apps/api/src/db.ts` + `schema.prisma` | — | `prisma.user.create` writes a row to Postgres (Neon). |
| 10 | Backend | `apps/api/src/app.ts` | 153 | `res.status(201).json({ userId })` |
| 11 | Browser | `app/sign-up/page.tsx` | 60-67 | Stash userId + email in `localStorage`, show success toast, `router.push("/builder")`. |
| 12 | Browser | `app/builder/layout.tsx` → `AppShell` | — | Auth gate sees `userId` in localStorage → renders sidebar + topbar + builder page. |

## 4.2 Scenario B — User login

Identical to A except step 7-8 are replaced by `findUnique` + `bcrypt.compare(plaintext, storedHash)`:

```167:170:apps/api/src/app.ts
    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });

    res.json({ userId: user.id });
```

If `ok` is false → 401, frontend shows "Invalid email or password" inline. If true → 200 with userId, frontend stashes it and redirects.

## 4.3 Scenario C — Accessing a protected route

User reloads `/builder/history` directly (no recent activity).

1. Server-render request hits Next, which renders `app/builder/history/page.tsx` inside `app/builder/layout.tsx`.
2. The layout returns `<AppShell>{children}</AppShell>` — but `AppShell` is a `"use client"` component, so Next sends the HTML as a placeholder + JS to hydrate.
3. On the client, `AppShell` runs:
   - `useMounted()` returns `true` after hydration.
   - `useLocalStorage("rcb_user_id")` reads localStorage.
4. **Branch 1:** `userId === null` → `useEffect` fires `router.replace("/sign-in")`. Meanwhile the loader (bouncing dots) shows.
5. **Branch 2:** `userId === "ckl…"` → render the sidebar + topbar + history page.
6. The history page's `useEffect` calls `fetch("/v1/resumes", { headers: { "x-user-id": userId } })`.
7. Backend validates the header (`!userId → 401`), runs `prisma.resume.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 25 })`, returns the array.
8. Frontend `setItems(json.items)` → table renders.

**Analogy.** The `AppShell` is a private-club bouncer; `useLocalStorage` is the wristband he checks. If you don't have one, he sends you back to the queue (`/sign-in`). The bartenders (API) **also** check the wristband (`x-user-id` header) before pouring you anything — defense in depth.

## 4.4 Scenario D — The main feature: tailor a resume

Already detailed in Part 1.6. Files involved:

1. `app/builder/page.tsx` — the form, state, the `onGenerate` handler.
2. `components/ui/file-dropzone.tsx` — capture the PDF.
3. `components/ui/textarea.tsx` — capture the JD.
4. `components/ui/progress-steps.tsx` — animate while waiting.
5. `apps/api/src/app.ts` (lines 102-132) — receive the request.
6. `multer` middleware — parse the multipart body.
7. `pdf.js-extract` — pull text from the buffer.
8. `apps/api/src/services/ai.ts` — extract keywords, build the response.
9. `packages/shared/src/index.ts` — `GenerateResumeResponseSchema.parse` validates the return value.
10. Frontend `setResume / setCoverLetter / setAts / setDone(true)` → React re-renders the result column.
11. `components/ui/toast.tsx` — pops "Resume tailored."
12. (Optional) User clicks Save → `POST /v1/resumes` → Prisma write → frontend re-fetches stats.

---

# Part 5 — Core concepts from zero

Each concept: **plain-English** definition + **real code from this repo** + **analogy**.

## 5.1 Middleware

**Plain.** A function that runs before (or after) the route handler. It can modify `req`/`res`, log, parse, authenticate, etc.

**This repo:**
```20:22:apps/api/src/app.ts
  const corsOrigin = process.env.CORS_ORIGIN;
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
  app.use(express.json({ limit: "2mb" }));
```
Plus `multer.single("resumePdf")` is route-scoped middleware on lines 73 and 102.

**Analogy.** Airport security checkpoints. CORS = the gate agent who stamps your ticket. `express.json` = the X-ray scanner that opens your bag (parses your JSON body) so the gate can see inside. `multer` = the dedicated lane for oversized luggage (file uploads). The plane (route handler) doesn't board you until you've passed all of them.

## 5.2 JWT (and why we *don't* use it here)

**Plain.** A JSON Web Token is a self-contained signed token: `{header}.{payload}.{signature}`. The server signs a userId with a secret; the client sends it on every request; the server verifies the signature.

**This repo intentionally doesn't use JWTs.** We use a far simpler scheme: the server returns a `userId` after sign-in, the client puts it in `localStorage` and sends it back as `x-user-id`:

```174:177:apps/api/src/app.ts
  app.get("/v1/resumes", async (req, res) => {
    const userId = req.header("x-user-id");
    if (!userId) return res.status(401).json({ error: "Missing x-user-id" });
```

**Why?** This is a v1 prototype. JWTs would be the right next step (so a malicious user can't trivially set someone else's userId in the header). See Part 7's interview Q&A — be ready to defend this trade-off.

**Analogy.** Right now we use **handwritten name tags** (anyone can scribble their name on one). JWTs are **tamper-proof bracelets** signed by the bouncer with a secret marker.

## 5.3 Password hashing

**Plain.** Run the password through a deliberately-slow function with a unique salt; store the hash. To verify, hash the candidate with the same salt and compare. You can never reverse the hash to get the password.

**This repo:**
```145:151:apps/api/src/app.ts
    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const user = await prisma.user.create({
      data: {
        email: parsed.data.email.toLowerCase(),
        passwordHash
      }
    });
```
And on sign-in:
```167:168:apps/api/src/app.ts
    const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });
```

**Why bcrypt?** Slow on purpose (cost factor 10 = ~10ms; a brute-forcer can't run it billions of times per second). Salt is automatic and embedded in the hash.

**Analogy.** A hash is a **paper shredder**. You can shred a document into confetti, but no one can reconstruct the original from the confetti. To verify someone else's document is the same, you shred theirs and compare confetti piles.

## 5.4 HTTP methods

**Plain.** Verbs that say what kind of operation you want.

| Method | Used in this repo | Purpose |
|---|---|---|
| `GET` | `/health`, `/v1/resumes` | Read; no body; idempotent |
| `POST` | every other endpoint | Create / submit; has a body |
| `PUT` / `PATCH` / `DELETE` | (not used; v1) | Update / partial-update / delete |

We use `POST` for "generate" too (even though it doesn't write to the DB) because the request has a body.

## 5.5 Status codes

**Plain.** A 3-digit number telling the client what happened.

| Code | Meaning | Where in this repo |
|---|---|---|
| `200` | OK | Most success cases |
| `201` | Created | `/v1/auth/signup`, `/v1/resumes` (POST) |
| `400` | Bad Request | All Zod-validation failures |
| `401` | Unauthorized | Missing / wrong creds |
| `409` | Conflict | Email already in use |
| `500` | Server Error | Unhandled exceptions (bubble out as Express defaults) |

The frontend reads `res.ok` (true if 200-299) and treats anything else as an error.

## 5.6 CORS

**Plain.** Cross-Origin Resource Sharing. Browsers refuse to let `http://localhost:3000` JS read responses from `http://localhost:4000` unless the server says "I trust this origin."

**This repo:**
```20:21:apps/api/src/app.ts
  const corsOrigin = process.env.CORS_ORIGIN;
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
```

If `CORS_ORIGIN` is unset → the `cors` library defaults to `Access-Control-Allow-Origin: *` (any origin allowed). Production should set `CORS_ORIGIN=https://resume.example.com`.

**Analogy.** A bouncer's guest list. The browser asks "is `localhost:3000` on the list?"; the server replies "yes, come in" or "no" via the `Access-Control-Allow-Origin` header.

## 5.7 Environment variables

**Plain.** Strings the OS gives a process at startup. Used for config that varies between environments (dev vs prod) or that must stay secret (DB passwords).

**This repo:**
- `apps/api/.env` (gitignored) — `DATABASE_URL`, `PORT`.
- `apps/api/.env.example` (committed) — template.
- `apps/web/.env.local.example` — template for `NEXT_PUBLIC_API_BASE`.

The API loads them with `dotenv`:
```1:8:apps/api/src/server.ts
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env") });
```

**Why prefix `NEXT_PUBLIC_` for browser-exposed values?** Next refuses to ship any other env var to the client. That way you can't accidentally leak `DATABASE_URL` into a JavaScript bundle.

## 5.8 Async / await

**Plain.** Pretend code is synchronous when it actually does I/O. `await x` waits for `x` (a Promise) to resolve before continuing the next line. Wraps in `try/catch` for errors.

**This repo, file uploads:**
```129:136:apps/web/src/app/builder/page.tsx
      const res = await fetch(`${API_BASE}/v1/builder/generate-pdf`, {
        method: "POST",
        headers: { "x-user-id": userId },
        body: form
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error ?? `Request failed: ${res.status}`);
```

Without `await`, `res` would be a Promise (not the response), and `res.ok` would be `undefined`. We `await` the network round-trip, then again for `res.json()` (which itself is async because it streams the body).

**Analogy.** A drive-through: regular code is "tell me your order, your name, your card, all at once." `async/await` is "place your order, drive forward and wait, pull up to the second window when food is ready" — but in code that *reads* like one straight script.

## 5.9 Try / catch

**Plain.** Wrap risky operations; if anything throws, control jumps to `catch`.

**This repo:**
```47:60:apps/web/src/app/sign-in/page.tsx
    setLoading(true);
    setSubmitError(null);
    try {
      const res = await fetch(`${API_BASE}/v1/auth/signin`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error ?? `Sign in failed (${res.status})`);
      localStorage.setItem("rcb_user_id", json.userId);
      localStorage.setItem("rcb_user_email", email);
      toast.success("Welcome back");
      router.push("/builder");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sign in failed";
      setSubmitError(msg);
    } finally {
      setLoading(false);
    }
```

The `finally` block always runs, success or failure. We use it to flip `loading` off so the spinner stops even when the request fails.

## 5.10 State management & re-rendering

**Plain.** React tracks "state" with `useState`. Calling the setter (`setX`) tells React "this thing changed; re-render the component (and its children)."

**This repo, the simplest example:**
```76:79:apps/web/src/app/builder/page.tsx
  const [jobDescription, setJobDescription] = useState(DEFAULT_JD);
  const [jdTouched, setJdTouched] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
```

When the user types in the JD textarea, `onChange` fires → `setJobDescription(newValue)` → React re-renders → the `<Textarea>` shows the new text → the `canRun` derived value recomputes → the Generate button might enable/disable.

`useMemo` and `useCallback` exist to **skip** unnecessary work between re-renders.

## 5.11 Lifting state up

**Plain.** When two children need the same data, move the state to their parent and pass it down via props.

**This repo:** the builder page **owns** `pdfFile` (line 78) and passes it to both:
- `<FileDropzone file={pdfFile} onFileChange={setPdfFile} />`
- `onGenerate` (which sends `pdfFile` to the API)
- `onSave` (which references the file's name + extracted-chars count)

`FileDropzone` doesn't own the file — it just receives it and reports changes upward. That's classic "lifting state."

---

# Part 6 — Commands and setup

## 6.1 Initial setup

```bash
git clone <repo>
cd Resume
npm install
```

Line by line:
- `git clone` — copy the repo locally.
- `cd Resume` — enter the project root.
- `npm install` — read **root** `package.json`, descend into every `workspaces` entry (`apps/*`, `packages/*`), install all their dependencies into one shared `node_modules` directory at the root. **Why?** Faster, smaller, and lets workspaces import each other by name.

## 6.2 Env files

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.local.example apps/web/.env.local
```

Fill in:
- `apps/api/.env` → `DATABASE_URL=...your Neon URL...`
- `apps/web/.env.local` → already correct (`NEXT_PUBLIC_API_BASE=http://localhost:4000`).

## 6.3 Database setup

```bash
npm run prisma:generate -w @app/api    # generate the Prisma client TS types
npm run prisma:migrate  -w @app/api    # create/apply migrations
```

- `prisma generate` reads `schema.prisma` and writes a typed JS/TS client into `node_modules/.prisma/client`. Without this, `import { PrismaClient } from "@prisma/client"` would have no methods.
- `prisma migrate dev` compares the schema vs. the DB, generates a SQL migration file, applies it. **Why migrations matter:** they're the source of truth for "how do I get a fresh DB to look like the current code." Without them you'd have to remember every CREATE TABLE statement you ran by hand.

## 6.4 Dev servers

Two terminals:

```bash
npm run dev:api       # → API on :4000
npm run dev:web       # → Web on :3000
```

Or one terminal:

```bash
npm run dev           # both, & forks the API into background
```

What each does:
- `dev:api` runs `tsx watch src/server.ts` inside the API workspace. `tsx` is "TypeScript run with watch" — like `node`, but reads `.ts` directly and re-runs on file changes.
- `dev:web` runs `cross-env NEXT_IGNORE_INCORRECT_LOCKFILE=true next dev --webpack` inside the Web workspace. `cross-env` sets the env var portably; `next dev --webpack` starts the Next dev server.

I confirmed both boot cleanly:

```
> @app/api@0.1.0 dev
API listening on http://localhost:4000

> @app/web@0.1.0 dev
▲ Next.js 16.2.4 (webpack)
✓ Ready in 326ms
```

Smoke-test the API:

```bash
curl http://localhost:4000/health
# → {"ok":true}
```

## 6.5 Tests

```bash
npm test -w @app/api
```

Runs `vitest run` (one-shot, not watch) inside the API. Output:

```
✓ src/app.test.ts (5 tests) 37ms
Tests  5 passed (5)
```

## 6.6 Lint and build

```bash
npm run lint  -w @app/web   # ESLint over the web app — currently zero errors
npm run build -w @app/web   # Next prod build — all 7 routes compile
npm run build -w @app/api   # tsc → dist/ JS for prod
npm run build               # both, in order (root script)
```

The web build output (verified):

```
Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /builder
├ ○ /builder/history
├ ○ /builder/settings
├ ○ /sign-in
└ ○ /sign-up
```

`○ (Static)` means every page can be pre-rendered. (They're all client-interactive but their initial HTML is static.)

## 6.7 Production start

```bash
npm run build && npm run start
```

(`start` per app: `next start` for web, `node dist/server.js` for API.)

---

# Part 7 — Interview-mode Q&A

## 7.1 Frontend — 20 questions

**Q1. Walk me through what happens when a user types `localhost:3000` and hits enter.**
A: Browser asks Next dev server (port 3000) for `/`. Next runs the root layout (`apps/web/src/app/layout.tsx`) which loads Inter + Plus Jakarta Sans via `next/font/google`, sets up the html/body, and wraps children in `ThemeProvider` + `ToastProvider`. Inside the layout, Next renders the matching page — for `/` that's `apps/web/src/app/page.tsx`, a server component (no `"use client"`). The HTML is sent to the browser, hydrated, and the user sees the polished landing page.

**Q2. What's the difference between a server component and a client component in this project?**
A: Server components (`app/page.tsx`, `app/not-found.tsx`, `app/layout.tsx`, `app/builder/layout.tsx`) render on the server, ship no JS to the browser, and can't use hooks. Client components (anything with `"use client"` at top — `sign-in/page.tsx`, `builder/page.tsx`, `theme-toggle.tsx`, `toast.tsx`, etc.) hydrate in the browser and can use `useState` / `useEffect`. We made everything that needs state a client component, and everything else server. That keeps the JS bundle small.

**Q3. Why is the theme provider its own file with `"use client"`?**
A: `next-themes` reads `localStorage` and sets a class on `<html>` — that's browser-only. Our `app/layout.tsx` is a server component. So we wrap `next-themes`' provider in a client component (`components/theme-provider.tsx`) and import that into the server layout.

**Q4. Show me how the design system is implemented.**
A: All tokens live in `apps/web/src/app/globals.css` as CSS custom properties on `:root` and `.dark`. Tailwind v4's `@theme {}` block re-exposes them as utility classes — so `bg-surface-2`, `text-fg-muted`, `font-display` all work. Components use both tokens (e.g. `var(--brand-primary)` in inline styles) and Tailwind utilities. `@custom-variant dark (&:where(.dark, .dark *))` makes class-based dark mode work.

**Q5. How do dark mode and SSR coexist without flicker?**
A: `next-themes` sets `class="dark"` on `<html>` from a tiny inline script before React hydrates. We pair that with `<html suppressHydrationWarning>` so React doesn't complain about server/client mismatch. The `useMounted()` hook (built on `useSyncExternalStore`) gates any UI that's truly different between server and client.

**Q6. Why did you build a custom `Button` component instead of using a library?**
A: Three reasons. (1) Total control over the design system tokens — every variant + size matches the spec. (2) Zero deps. (3) The `buttonClasses()` helper is reused by `LinkButton` so a `<Link>` can look exactly like a `<button>` without the invalid HTML of `<button><a>...</a></button>`.

**Q7. Why `LinkButton` exists.**
A: Wrapping `<Link>` inside `<Button>` produces `<button><a></a></button>` — invalid HTML, broken accessibility (the inner anchor isn't tabbable correctly). `LinkButton` renders a styled `<a>` (Next.js `<Link>`) using the same `buttonClasses()` helper.

**Q8. Walk me through the `/builder` page state machine.**
A: It owns `userId` (from localStorage), `jobDescription` + `jdTouched`, `pdfFile`, `loading`, `done`, `error`, `resume / coverLetter / ats`, `extractedChars`, `history`, `saving`, `saved`, `resetOpen`. Derived values: `jdLength`, `jdError`, `canRun`, `stats` (memoized). The flow is: user fills form → `canRun = true` → click Generate → `setLoading(true)` → fetch → on success populate result states + `setDone(true)` (drives the progress bar to 100%) → toast → smooth-scroll to results.

**Q9. Why `useMemo` for `stats`?**
A: `stats = useMemo(() => ({ total, avg, cover, last }), [history])` only recomputes when history changes. Without it, every keystroke in the JD textarea triggers a re-render that would re-iterate the history array. Cheap, but pointless.

**Q10. How does the file upload work end-to-end?**
A: `<FileDropzone>` is controlled (`file={pdfFile}` + `onFileChange={setPdfFile}`). Locally it validates (PDF mimetype + size). On Generate, we build a `FormData`: `form.append("resumePdf", pdfFile)`, set the `x-user-id` header, omit `Content-Type` (browser sets `multipart/form-data; boundary=...` itself). Server-side, `multer.single("resumePdf")` parses it into `req.file.buffer`. We hand the buffer to `pdf.js-extract` and return the result.

**Q11. How does the toast system work?**
A: `<ToastProvider>` is mounted in the root layout. It owns an array of toast items in state. `useToast()` returns `{ show, success, error, info }` from a React Context. Calling `success("Saved")` pushes a new item; a `setTimeout(4000)` removes it. The toast UI uses `animate-slide-in-right` and a CSS-animated progress bar.

**Q12. How does ⌘K work?**
A: In `topbar.tsx`, a `useEffect` adds a `keydown` listener that checks `(e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k"`. If matched, `e.preventDefault()` + `searchRef.current?.focus()`. The cleanup function removes the listener on unmount.

**Q13. How do you protect routes?**
A: `app/builder/layout.tsx` returns `<AppShell>{children}</AppShell>`. The shell uses `useLocalStorage("rcb_user_id")`; if it's `null`, a `useEffect` fires `router.replace("/sign-in")`. While checking, a `dot-loader` shows. Every route under `/builder` is protected for free thanks to layout composition.

**Q14. Why use `useSyncExternalStore` for `useMounted` and `useLocalStorage`?**
A: React 19 added an ESLint rule (`react-hooks/set-state-in-effect`) that flags synchronous `setState` inside `useEffect`. The classic `useEffect(() => setMounted(true), [])` triggers it. `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)` is the canonical replacement: it reads external state in a way that's SSR-safe and rule-compliant.

**Q15. How does the active sidebar pill work without Framer Motion?**
A: Pure Tailwind. The active item gets `bg-[var(--brand-soft)] text-[var(--brand-primary)]` and an absolutely-positioned `<span>` that's a 0.5px-wide colored bar on the left edge. Inactive items get a `group-hover:rotate-[8deg]` icon transform on the icon span.

**Q16. Walk me through the password-strength meter.**
A: `scorePassword(value)` in `password-strength.tsx` returns `"empty" | "weak" | "fair" | "strong"` based on length, mixed case, digits, and symbols. The component renders three bars; how many are filled depends on the strength, and the color shifts from red → amber → green.

**Q17. What's the typing experience like for the JD textarea?**
A: `<Textarea>` is controlled via `value={jobDescription}`. On `onBlur` we set `jdTouched = true`. The derived `jdError` only renders when `jdTouched && jdLength < 20`. So users don't see "too short" while still typing the first 19 chars.

**Q18. Where are CSS variables defined and where are they consumed?**
A: All `--*` variables in `:root` and `.dark` in `apps/web/src/app/globals.css`. Components consume them either via Tailwind utilities (`bg-surface-2` because of `@theme`) or directly with arbitrary values like `bg-[var(--brand-primary)]`. Both are equivalent — the arbitrary syntax is more verbose but works for tokens we didn't bridge into `@theme`.

**Q19. How do animations and reduced-motion coexist?**
A: All keyframes live in `globals.css`. At the bottom there's a `@media (prefers-reduced-motion: reduce)` block that overrides `animation-duration` and `transition-duration` to 0.01ms for everything. So users with reduced-motion turned on at the OS level see static UI.

**Q20. What would you change to make the frontend production-ready?**
A: (1) Real auth — `httpOnly` cookie + JWT instead of `x-user-id`. (2) Image-optimized illustrations on the landing/404. (3) Replace the optimistic `setSaved(true)` with a proper toast retry pattern on failure. (4) Add Sentry for error tracking. (5) Add Playwright tests for the main flows. (6) Lazy-load heavy pages (history table) with `next/dynamic` to shrink initial JS.

## 7.2 Backend — 15 questions

**Q1. Why split `app.ts` and `server.ts`?**
A: `app.ts::createApp()` returns a fully-configured Express app with no port binding. `server.ts` calls `createApp().listen(port)`. This makes tests trivial — they call `app.listen(0)` (OS assigns a free port) and run requests against it.

**Q2. Walk me through a sign-up.**
A: POST `/v1/auth/signup` with `{ email, password }` → Zod validates → `prisma.user.findUnique` checks for an existing email (returns 409 if so) → `bcrypt.hash(password, 10)` → `prisma.user.create({ data: { email, passwordHash } })` → `res.status(201).json({ userId })`.

**Q3. Why bcrypt? Why cost 10?**
A: bcrypt is slow on purpose to defeat brute-force. Cost 10 means 2^10 internal iterations (~10ms). Higher cost = more secure but worse UX during sign-in. 10 is the sane default.

**Q4. Why is the same error message used for "no user" and "wrong password"?**
A: To avoid leaking whether an email exists in our DB. If "Email not found" and "Wrong password" were different errors, an attacker could enumerate users.

**Q5. Why `.toLowerCase()` on email lookups?**
A: We canonicalize email to lowercase on both create and read. Otherwise `Alex@x.com` and `alex@X.COM` would be different users. The DB has `@unique` on email so this also means we can't accidentally have two casings of the same email.

**Q6. Why Zod?**
A: Runtime input validation. TypeScript only checks types at compile time; HTTP bodies are strangers. Zod throws / returns errors on bad data and we return them as 400. The shared package (`@app/shared`) means front- and backend agree on the shapes.

**Q7. How does file upload work?**
A: `multer({ storage: memoryStorage(), limits: { fileSize: 10MB } })`. `upload.single("resumePdf")` is route-scoped middleware that parses multipart bodies and populates `req.file.buffer`. We then run `pdfExtract.extractBuffer(req.file.buffer)` to get the text content.

**Q8. Why `memoryStorage` instead of `diskStorage`?**
A: We don't need to keep the PDF — we just extract text and discard it. Disk storage would mean orphan files to clean up. Memory storage is faster and simpler for files ≤10 MB.

**Q9. Why is the AI service abstracted behind an interface?**
A: Today we use a deterministic mock (`mockClient()`). Tomorrow we want OpenAI or Anthropic. The `AiClient` interface lets us swap implementations without touching `app.ts`. The `createAiClient()` factory is the single decision point.

**Q10. Walk me through the keyword extraction.**
A: `extractKeywords(jd)` lowercases, removes punctuation, splits on whitespace, filters tokens shorter than 3 chars and a hardcoded stop-word list, frequency-counts, sorts desc, takes top 12. `keywordCoverageScore(keywords, resumeText)` returns the percent of those keywords that appear in the resume — that's the "ATS score."

**Q11. How does Prisma know about my schema?**
A: `prisma generate` reads `apps/api/prisma/schema.prisma` and emits a typed client into `node_modules/@prisma/client`. We import `PrismaClient` and call methods like `prisma.user.findUnique(...)`. Type errors at compile time, runtime queries are SQL under the hood.

**Q12. Why a singleton `prisma` instance in `db.ts`?**
A: In dev, `tsx watch` re-imports modules on every change. Each new `PrismaClient` opens a new connection pool. Without a singleton, you exhaust Postgres's max connections in minutes. The `globalThis.__prisma` guard is the standard Prisma-with-watch pattern.

**Q13. Why the `@@index([userId, createdAt(sort: Desc)])`?**
A: `GET /v1/resumes` does `findMany({ where: { userId }, orderBy: { createdAt: "desc" } })`. Without an index, Postgres scans the whole resumes table and sorts. The composite index lets it walk the index in order — O(log n) lookup, no sort.

**Q14. What's the trade-off of `x-user-id` auth?**
A: Trivial to implement, but trivial to forge — anyone can set `x-user-id: <someone-else's-cuid>` and read their data. Fine for v1 demo. Production should switch to a JWT in an `httpOnly` cookie or a session token.

**Q15. Why isn't there a real DELETE endpoint? What does the History page actually do?**
A: V1 ships read-only history. There's no DELETE on `/v1/resumes/:id` yet. The History page just renders what came back from `GET /v1/resumes`. Adding DELETE is straightforward — `prisma.resume.deleteMany({ where: { id, userId } })` (note the `userId` in the where clause to prevent IDOR).

## 7.3 Architecture — 10 questions

**Q1. Why a monorepo?**
A: Three packages — web, api, shared types — that change together. A monorepo (npm workspaces) means a single `npm install`, atomic PRs across boundaries, and the `@app/shared` package can be imported by both apps without publishing it. Trade-off: more moving parts than a single repo.

**Q2. Why Next.js + Express? Why not Next API routes only?**
A: Two reasons. (1) The API is **stateful** (Postgres, file uploads, AI work) — fitting that into Next.js Route Handlers is possible but awkward, especially for streaming responses. (2) Two processes can be deployed and scaled independently. Trade-off: more infrastructure to run.

**Q3. Why Postgres + Prisma over MongoDB?**
A: Resumes have a clear relational shape (User has many Resumes). `Json` columns handle the unstructured parts (resumeJson, atsFeedback). Prisma gives us typed queries and migrations. MongoDB would work but we'd lose constraint enforcement (`@unique` on email) at the DB level.

**Q4. Why Zod schemas in a shared package?**
A: Single source of truth. `GenerateRequestSchema` lives in `packages/shared/src/index.ts`; both the API (validates the request) and (potentially) the frontend (could validate before sending) use the same definition. If the contract changes, both ends break at compile time, not at runtime.

**Q5. Why store the userId in `localStorage` instead of a cookie?**
A: V1 simplicity. localStorage is trivially readable from JS. Trade-offs: (1) no XSS protection — a malicious script could read it. (2) not sent automatically with cross-origin requests. The right path is `httpOnly` cookies + a session token; we'd lose the "send the userId in a header" simplicity but gain real security.

**Q6. Why use Tailwind v4 over v3 / over plain CSS?**
A: Tailwind v4 is faster (~10x compile speed), has zero JS config (everything in CSS via `@theme` and `@custom-variant`), and integrates nicely with our token-based design system. Plain CSS would scale poorly — we'd end up reinventing utility classes or hand-writing 50+ button variants.

**Q7. Why `next-themes` instead of rolling our own?**
A: It handles the dark-mode flash (FART — flash of incorrect theme) via a tiny inline script that runs **before** React hydrates. Reimplementing that correctly is fiddly. ~3KB gzipped — worth it.

**Q8. Why no Redux / Zustand?**
A: We don't have global app state beyond auth (userId in localStorage) and theme (next-themes). Per-page state is small enough to live in `useState`. Reaching for Redux at this size is over-engineering.

**Q9. Walk me through a hot path: time-to-first-byte for `/builder`.**
A: Browser → Next dev server → `app/layout.tsx` runs (server) → fonts load (cached after first request) → `app/builder/layout.tsx` runs (server, returns `<AppShell>` placeholder + JS) → HTML streams to browser → React hydrates → `AppShell` reads localStorage → if signed in, renders the dashboard. Total: ~300ms after first compile, much less in production.

**Q10. If you had a week to harden this, what would you do first?**
A: (1) Replace `x-user-id` with JWT in httpOnly cookie. (2) Add rate-limiting (`express-rate-limit`) to `/v1/auth/*`. (3) Add Helmet for security headers. (4) Add structured logging (pino). (5) Add request-ID propagation. (6) Set `CORS_ORIGIN` strictly. (7) Add idempotency keys to `POST /v1/resumes` so double-clicks don't create duplicates. (8) Add Sentry / OpenTelemetry. (9) Playwright tests for the full happy path. (10) Real LLM integration with retry + timeout.

---

# Part 8 — Explain like I built it

> Read this aloud once. It's the "narrative" version that sounds natural in an interview.

I built this as a **monorepo with three workspaces**: `apps/web`, `apps/api`, and `packages/shared`. The reason for that structure is the front- and backend share request/response schemas; if I let them drift apart, the contract would break silently. So I put the Zod schemas in `packages/shared` and both apps import them — same source of truth, compile-time errors if anyone breaks it.

For the **frontend**, I chose Next.js with the App Router because I wanted server-rendered pages where there's no interactivity (`/`, `/not-found`) and client components where there is (`/builder`, the auth pages). Server components ship zero JS to the browser, so the landing page is fast even on flaky connections. I used `next/font/google` to self-host **Inter** (body) and **Plus Jakarta Sans** (display) — that gives a polished SaaS feel without external font requests.

The **design system** lives entirely in `apps/web/src/app/globals.css`. I defined every token as a CSS custom property (`--brand-primary`, `--surface-2`, `--shadow-glow`, etc.) and bridged them into Tailwind v4 with `@theme {}` so I could write `bg-surface-2` and `text-fg-muted` everywhere. Dark mode is class-based (`@custom-variant dark (&:where(.dark, .dark *))`) and `next-themes` flips a class on `<html>`.

I built a **small UI component library** (`components/ui/`) — `Button`, `Card`, `Input`, `Textarea`, `Badge`, `Skeleton`, `Modal`, `Toast`, `FileDropzone`, `StatsCard`, `ProgressSteps`, `EmptyState`, plus an inline-SVG `Icon` set. I deliberately avoided libraries like Radix or Lucide because (a) my needs are simple, (b) zero deps means a smaller bundle, (c) total control over animations and tokens. The `ToastProvider` lives in the root layout so any component can call `useToast().success("Saved")`.

The **builder page** is the heart of the app. I lift form state (`jobDescription`, `pdfFile`) into the page component, derive `canRun` and validation booleans, and the Generate button is disabled until those line up. On submit I POST a `FormData` to `/v1/builder/generate-pdf` with the user's PDF + JD. The backend extracts text, runs my AI service, and returns `{ resume, coverLetter, ats, extractedChars }` — I `setResume(...)` etc. and React re-renders the result column with a stagger animation. There's a stepped progress bar that fills 0 → 95% over ~9 seconds and snaps to 100% when the response lands.

For the **backend**, I chose Express because the team was familiar with it. `server.ts` is the bootstrap; `app.ts` exports a `createApp()` that returns a fully-configured Express app — that split is what lets my Vitest integration tests build the app and bind to ephemeral ports. The middleware order matters: `cors` → `express.json` → routes → (route-scoped) `multer.single` for file uploads.

I keep auth **deliberately simple in v1**: signup hashes the password with `bcrypt` (cost 10), returns a `userId`; the frontend stashes it in `localStorage` and sends it on every protected request as `x-user-id`. I'd switch to a JWT in an `httpOnly` cookie before shipping to real users, but for a take-home / portfolio piece this is fine and easy to explain.

The **AI service** (`services/ai.ts`) is a deterministic mock that does real keyword extraction and scoring — so the demo feels useful without burning OpenAI credits. The `AiClient` interface is the seam: `createAiClient()` returns the mock today, and tomorrow it returns an OpenAI adapter when `process.env.AI_PROVIDER === "openai"`.

I chose **Postgres via Prisma + Neon**. Prisma gives me typed queries and migrations; Neon gives me a free serverless Postgres that "just works." The schema is tiny: `User` and `Resume`, with a composite index on `(userId, createdAt DESC)` so the history endpoint stays fast. I use `JsonB` columns for the unstructured resume + ATS feedback because they don't need to be queried.

For **testing**, I wrote 5 Vitest tests that cover routing, validation, and the auth header check — without touching Prisma. I run lint + tests + build in CI before deploying. Locally I have `npm run dev:api` and `npm run dev:web` and visit `localhost:3000`.

If I had **another sprint**, here's what I'd do, in order: (1) JWT auth + httpOnly cookies. (2) Rate-limit `/v1/auth/*`. (3) Helmet security headers. (4) Real LLM provider behind the AiClient interface. (5) Add a DELETE endpoint for history rows + the corresponding UI. (6) Playwright tests for the full happy path. (7) Sentry. (8) Image-optimized illustrations on the landing.

The thing I'm most proud of is the **details** — the inline form validation that only shows after blur, the smooth-scroll to results after generation, the ⌘K shortcut, the `prefers-reduced-motion` respect, the password strength meter, the SVG ATS score ring, the dot-loader during the auth check, the active-pill icon rotating 8° on hover. None of it is rocket science, but together they're what makes a SaaS feel **professional** instead of just functional.

---

## Final checklist — am I ready?

- [x] I can name every file and what it does (Parts 2 & 3).
- [x] I can draw the architecture diagram from memory (Part 1).
- [x] I can walk through registration, login, protected routes, and the main feature step by step (Part 4).
- [x] I can explain middleware, JWT (and why we don't), bcrypt, HTTP, status codes, CORS, env vars, async/await, try/catch, state, re-rendering, and lifting state with examples from this repo (Part 5).
- [x] I can run, test, lint, and build the project from a clean clone (Part 6).
- [x] I have ready answers for 45+ likely interview questions (Part 7).
- [x] I can speak about the project in my own voice for 3-5 minutes (Part 8).

Good luck. You built it — go own it.
