# BriefReady

**AI suggests. Evidence confirms.**

BriefReady converts vague, unstructured client project requests (from WhatsApp, email, or chat) into structured, editable, evidence-verified project briefs.

Built as a **unified full-stack TypeScript application** (Next.js App Router + Node.js Route Handlers + NVIDIA NIM / Google Gemini REST APIs) with zero Python cold starts, zero cross-origin hops, and zero external runtime dependencies beyond Next.js, React, and Lucide.

> **Core Principle:** Never present an assumption as a confirmed client requirement.

---

## Live Deployment

- **App & API (Unified Vercel Deployment):** https://briefready-pied.vercel.app
- **Health Endpoint:** https://briefready-pied.vercel.app/api/health
- **Analyze Endpoint:** `POST https://briefready-pied.vercel.app/api/analyze`

---

## Architecture

```
BriefReady/
└── frontend/                       # Unified Next.js 15 + TypeScript full-stack app
    ├── src/
    │   ├── app/
    │   │   ├── api/
    │   │   │   ├── analyze/route.ts   # POST /api/analyze (Node.js runtime, stateless)
    │   │   │   └── health/route.ts    # GET/POST /api/health
    │   │   ├── layout.tsx             # Geist typography & metadata
    │   │   ├── globals.css            # Design tokens & subtle animations
    │   │   └── page.tsx               # Workspace shell & state orchestration
    │   ├── lib/briefready/            # Pure TypeScript Evidence Gate & pipeline
    │   │   ├── config.ts              # Server-side env config
    │   │   ├── validation.ts          # Strict JSON schema validator (strips AI status)
    │   │   ├── textNormalizer.ts      # Offset-preserving quote matcher, numbers/dates, injection detection
    │   │   ├── vagueTerms.ts          # Context-aware vague/subjective/conditional detector
    │   │   ├── evidenceGate.ts        # Independent verification engine
    │   │   ├── rulesExtractor.ts      # Deterministic Rules-Only fallback extractor
    │   │   ├── aiExtractor.ts         # Direct NVIDIA NIM / Gemini REST calls (no SDK bloat, no AFC loop)
    │   │   ├── gapFinder.ts           # 9-decision evaluator (Content: Text & Images)
    │   │   ├── briefBuilder.ts        # Spec brief + confirmed-only checklist + highlights
    │   │   ├── questionGenerator.ts   # Max 5 prioritised, copy-ready client questions
    │   │   ├── pipeline.ts            # Orchestrates extract -> verify -> retry once -> fallback
    │   │   └── rateLimit.ts           # In-memory sliding-window per-IP rate limiter
    │   ├── components/                # Modular SaaS UI components
    │   ├── services/api.ts            # Same-origin typed API client
    │   ├── types/index.ts             # Shared TypeScript interfaces
    │   └── __tests__/
    │       ├── data/labelled_requests.json  # 24 manually labelled evaluation requests
    │       ├── engine.test.ts               # Evidence Gate, retry, fallback, dataset & API tests
    │       └── workspace.test.tsx           # Interactive UI & editing tests
    ├── vercel.json
    └── .env.example
```

---

## Local Development

```bash
cd frontend
npm install
cp .env.example .env.local
# Add NVIDIA_API_KEY (or GEMINI_API_KEY) inside frontend/.env.local (optional — runs Rules-Only mode if blank)

npm run dev
```

Open `http://localhost:3000`.

---

## Environment Variables (`frontend/.env.local` / Vercel)

| Variable | Default | Description |
| --- | --- | --- |
| `AI_PROVIDER` | *(auto)* | `"nvidia"`, `"gemini"`, or `"none"` (auto-selects `nvidia` if `NVIDIA_API_KEY` is set, else `gemini`). |
| `NVIDIA_API_KEY` | *(empty)* | Server-only NVIDIA NIM API key. Never prefix with `NEXT_PUBLIC_`. |
| `NVIDIA_MODEL` | `nvidia/nemotron-3.5-lightning-30b-a3b` | Primary NVIDIA NIM model used for structured JSON extraction. |
| `GEMINI_API_KEY` | *(empty)* | Optional server-only Google Gemini API key (used as fallback if NIM fails, or primary if selected). |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model used when Gemini extraction is active. |
| `AI_TIMEOUT_MS` | `20000` | Timeout (ms) per provider call before falling back to Gemini or Rules-Only mode. |
| `MAX_REQUEST_LENGTH` | `8000` | Maximum characters accepted by `POST /api/analyze`. |
| `RATE_LIMIT_PER_MINUTE` | `20` | Per-IP in-memory sliding-window limit. |
| `FORCE_RULES_ONLY` | `false` | Force Rules-Only mode even if AI API keys are configured. |

---

## Testing

```bash
cd frontend
npx tsc --noEmit
npm test
npm run build
```

Verified TypeScript suite results:
- **21 / 21 Vitest tests passed** (`engine.test.ts` + `workspace.test.tsx`)
- **24 manually labelled cases:** `149` confirmed points checked, **`0` unverified confirmed points**
- **Missing-decision recall:** `97.35%`
- **Missing-decision precision:** `93.22%`
- **Prompt-injection detection:** `3 / 3` caught

---

## Security & Privacy
- Stateless in-memory processing — no database, no saved messages, no request logging.
- `NVIDIA_API_KEY` / `GEMINI_API_KEY` live exclusively inside server-side Node.js Route Handlers.
- Pasted client text is wrapped in `<CLIENT_REQUEST_DATA>` untrusted-data delimiters; embedded prompt-injection commands are detected, flagged, and rejected.
- Same-origin `/api/*` routing eliminates CORS exposure and cross-region hop latency.
