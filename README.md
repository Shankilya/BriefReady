# BriefReady

**AI suggests. Evidence confirms.**

BriefReady converts vague, unstructured client project requests (from WhatsApp, email, or chat) into structured, editable, evidence-verified project briefs.

> **Core Principle:** Never present an assumption as a confirmed client requirement.

---

## Product Overview

Freelancers, developers, designers, and small teams frequently receive incomplete project briefs such as:

> *"Hi! We need a modern website for our bakery in Vashi. Home, Menu and Contact pages. Customers should be able to order on WhatsApp. We will send the photos. Need it ASAP, before Diwali if possible. Please keep it simple."*

BriefReady sits between receiving a message and starting development. It independently checks every extracted claim against the exact original text and classifies decisions strictly into:

- **Confirmed** — Verbatim quote exists in the original request, numbers/dates match, no ungrounded assumptions, and no unresolved ambiguity.
- **Unclear** — Mentioned in the request, but contains vague, subjective, conditional, or conflicting phrasing (e.g., *modern*, *simple*, *ASAP*, *before Diwali if possible*).
- **Missing** — Not answered in the request (displayed as **`To be confirmed`**).

---

## Architecture

```
BriefReady/
├── backend/                  # FastAPI + Pydantic v2 + Google Gemini API
│   ├── app/
│   │   ├── main.py           # FastAPI entry point, CORS, metadata-only logging
│   │   ├── config.py         # Environment-based settings
│   │   ├── api/
│   │   │   └── routes.py     # POST /api/analyze, GET/POST /api/health, rate limiting
│   │   ├── models/
│   │   │   └── schemas.py    # Strict Pydantic schemas (AI cannot assign final status)
│   │   ├── services/
│   │   │   ├── ai_extractor.py      # Gemini structured-output extractor + retry support
│   │   │   ├── rules_extractor.py   # Deterministic Rules-Only fallback extractor
│   │   │   ├── evidence_gate.py     # Independent verification engine
│   │   │   ├── gap_finder.py        # 9-decision gap finder (Content: Text & Images)
│   │   │   ├── brief_builder.py     # Editable brief + confirmed-only checklist + highlights
│   │   │   ├── question_generator.py# Max 5 prioritised, copy-ready client questions
│   │   │   └── pipeline.py          # Orchestrates extraction -> gate -> retry -> outputs
│   │   └── utils/
│   │       ├── text_normalizer.py   # Offset-preserving quote matcher, numbers/dates, injection detection
│   │       └── vague_terms.py       # Context-aware vague/subjective/conditional vocabulary
│   ├── tests/
│   │   ├── data/labelled_requests.json  # 24 manually labelled evaluation cases
│   │   ├── test_evidence_gate.py
│   │   ├── test_gap_finder.py
│   │   ├── test_brief_builder.py
│   │   └── test_api.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/                 # Next.js (App Router) + TypeScript + Tailwind CSS + Lucide React
│   ├── src/
│   │   ├── app/              # page.tsx, layout.tsx, globals.css
│   │   ├── components/       # Modular workspace panels & UI states
│   │   ├── services/api.ts   # Typed REST client
│   │   ├── types/index.ts    # TypeScript interfaces matching backend schemas
│   │   └── __tests__/        # Vitest + React Testing Library interaction tests
│   ├── vercel.json
│   └── .env.example
└── render.yaml               # Render Blueprint for backend deployment
```

### Nine Evaluated Decisions
First 5 priority decisions:
1. **Pages**
2. **Features**
3. **Content** *(evaluated separately for **Text & Copy** and **Images & Media**)*
4. **Deadline**
5. **Definition of Done**

Additional 4 decisions:
6. **Project Goal**
7. **Look and Feel**
8. **Hosting and Handover**
9. **Budget**

### Security & Privacy Design
- **No database, no persistence:** Submitted requests are processed in memory and never stored or logged.
- **Backend-only API key:** `GEMINI_API_KEY` stays strictly on the FastAPI server and is never exposed in frontend bundles.
- **Untrusted data boundary:** Pasted text is wrapped inside `<CLIENT_REQUEST_DATA>` delimiters; embedded prompt-injection commands are detected, flagged, and rejected by the Evidence Gate.
- **Input & rate limits:** Configurable maximum request length (`MAX_REQUEST_LENGTH`, default `8000` chars) and per-IP sliding-window rate limiting (`RATE_LIMIT_PER_MINUTE`, default `20`).
- **Clear AI disclosure:** UI displays whether Google Gemini or local Rules-Only mode is active.

---

## Local Development

### Prerequisites
- Python 3.11+
- Node.js 20+ and npm
- Optional: A Google Gemini API key (without it, BriefReady automatically runs in **Rules-only mode**)

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Add your GEMINI_API_KEY inside backend/.env (optional for Rules-only mode)

uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env.local
# Default NEXT_PUBLIC_API_URL=http://127.0.0.1:8000

npm run dev
```

Open `http://localhost:3000`.

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Default | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | *(empty)* | Server-side Google Gemini API key. If empty, Rules-Only mode is used. |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model used for structured JSON extraction. |
| `GEMINI_TIMEOUT_SECONDS` | `15` | Per-call timeout before falling back to Rules-Only mode. |
| `MAX_REQUEST_LENGTH` | `8000` | Max character length accepted by `POST /api/analyze`. |
| `RATE_LIMIT_PER_MINUTE` | `20` | In-memory per-IP request limit. |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed frontend origins. |
| `FORCE_RULES_ONLY` | `false` | Force Rules-Only mode even if `GEMINI_API_KEY` is set. |

### Frontend (`frontend/.env.local`)
| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000` | Public URL of the FastAPI backend. |

---

## API Documentation

### `GET /api/health` and `POST /api/health`
Returns service readiness and whether Gemini AI extraction is configured.

```json
{
  "status": "ok",
  "ai_configured": false,
  "mode": "rules_only",
  "model": "gemini-2.5-flash",
  "version": "1.0.0"
}
```

### `POST /api/analyze`
Request body:
```json
{
  "text": "Hi! We need a modern website for our bakery in Vashi..."
}
```

Response includes:
- `original_request` (verbatim, unmodified)
- `processing_mode` (`"ai_verified"` or `"rules_only"`)
- `ai_status` (availability, model, fallback reason, retry count)
- `privacy_notice`
- `prompt_injection_warning` & `prompt_injection_note`
- `extracted_points`, `verification_results`, `confirmed_points`, `unclear_points`, `missing_decisions`
- `decisions` (9 evaluations, with `content.sub_parts` split into `text` and `images`)
- `vague_term_flags` (term, category, character span, reason)
- `highlights` (non-overlapping exact spans for UI highlighting)
- `brief` (10 structured editable fields; unresolved fields default to `"To be confirmed"`)
- `deliverables_checklist` (strictly confirmed items only)
- `client_questions` (maximum 5 prioritised, copy-ready questions)
- `summary_counts`

Status codes:
- `200 OK` — Analysis completed
- `413 Content Too Large` — Request exceeds `MAX_REQUEST_LENGTH`
- `422 Unprocessable Content` — Empty/missing request text
- `429 Too Many Requests` — Rate limit exceeded (`Retry-After` header included)

---

## Testing

### Backend (Pytest + 24-case Labelled Dataset)
```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v -s
```

Latest measured run (Rules-Only pipeline on 24 manually labelled requests):
- **27 / 27 tests passed**
- **149 confirmed points checked, 0 unverified confirmed points**
- **Missing-decision recall:** 97.35%
- **Missing-decision precision:** 93.22%
- **Prompt-injection detection:** 3 / 3 adversarial cases caught

### Frontend (Vitest + React Testing Library)
```bash
cd frontend
npm test
npm run build
```

---

## Deployment

### Backend → Render
1. Push this repository to GitHub (`https://github.com/Shankilya/BriefReady`).
2. Create a new **Blueprint** (using `render.yaml`) or **Web Service** on Render pointing to `rootDir: backend`.
3. Set environment variables on Render:
   - `GEMINI_API_KEY`: your Google Gemini API key
   - `CORS_ORIGINS`: your deployed Vercel frontend URL (e.g. `https://briefready.vercel.app`)
4. Verify `GET https://<your-render-url>/api/health`.

### Frontend → Vercel
1. Import the GitHub repository into Vercel.
2. Set **Root Directory** to `frontend`.
3. Add environment variable:
   - `NEXT_PUBLIC_API_URL`: your Render backend URL (e.g. `https://briefready-api.onrender.com`)
4. Deploy and verify the live URL end-to-end.

---

## Out of Scope (Round 2)
Authentication, databases, saved projects, file uploads, pricing estimates, contracts, project management dashboards, external integrations, and automatic client messaging are intentionally excluded.
