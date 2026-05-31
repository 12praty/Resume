# Resume & Cover Letter Builder

Monorepo with:

- `apps/web`: Next.js UI
- `apps/api`: Express API (mock AI provider in v1)
- `packages/shared`: shared Zod schemas/types

## Prerequisites

- Node.js 22+ recommended (Node 23 works too)

## Install

```bash
npm install
```

## Run locally

In two terminals:

```bash
npm run dev:api
```

```bash
npm run dev:web
```

Or run both (macOS/Linux):

```bash
npm run dev
```

Open `http://localhost:3000`.

API runs at `http://localhost:4000`.

## Test

```bash
npm test
```

## Build

```bash
npm run build
```

