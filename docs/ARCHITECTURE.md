# Briefdesk System Architecture

## 1. Architectural Overview

Briefdesk is a full-stack Next.js (App Router) TypeScript application designed to convert unstructured academic and professional documents into verified, actionable task workspaces. It runs on serverless Next.js API routes backed by Supabase PostgreSQL (with Row-Level Security) and Google's Gemini API, with a clearly labeled browser-persisted Demo Mode for zero-setup evaluation.

```mermaid
flowchart LR
    U[User Browser] -->|"PDF / TXT / Paste"| ING["/api/documents/analyze"]
    ING -->|"unpdf / UTF-8"| PARSE[Text Normalizer]
    PARSE -->|"Untrusted Content Wrapper"| AI[Gemini API JSON Mode]
    AI -->|"Zod Schema Check"| VER[Deterministic Evidence Verifier]
    VER -->|"Verified Plan + Tasks"| DB[(Supabase PostgreSQL + RLS)]
    U -->|"Interactive Workspace"| DB
    U -->|"Document Q&A"| QA["/api/qa"]
    QA -->|"Citation Verification"| DB
    U -->|"Export"| EXP[ICS / CSV / JSON / Checklist]
```

---

## 2. Layer Responsibilities

### 2.1 Presentation Layer (`src/app/`, `src/components/`)
- **Landing Page (`/`):** Product overview, workflow explanation, and direct entry to Demo Mode or Cloud Sign-In.
- **Authentication (`/login`, `/signup`):** Supabase Auth email/password sign-in and registration, plus explicit Demo Mode activation.
- **AppShell (`src/components/app-shell.tsx`):** Responsive sidebar, mobile navigation drawer, theme switcher (`light`, `dark`, `system`), and Demo Mode banner.
- **Dashboard (`/dashboard`):** Database-backed metrics (uploaded documents, pending/completed tasks, completion progress, upcoming deadlines, recent documents).
- **Document Upload (`/upload`):** Drag-and-drop PDF/TXT uploader, pasted-text mode, client-side size/type validation, and processing feedback.
- **Document Workspace (`/documents/[id]`):** Action checklist (CRUD, priority, overdue indicators), Intelligence Brief, Grounded Document Q&A, raw source viewer, and export toolbar (JSON, CSV, ICS, Clipboard).
- **All Documents (`/documents`), Task Manager (`/tasks`), Settings (`/settings`):** Search/filter views, global task management, and service health diagnostics.

### 2.2 Server API Layer (`src/app/api/`)
- `GET /api/health` — Reports non-secret capability flags (`supabaseConfigured`, `geminiConfigured`, `demoModeEnabled`).
- `POST /api/auth/demo` & `DELETE /api/auth/demo` — Toggles `briefdesk_demo` cookie.
- `POST /api/documents/analyze` — Rate-limited document ingestion, PDF/TXT parsing, Gemini extraction, deterministic verification, and persistence.
- `GET /api/documents` & `GET|DELETE /api/documents/[id]` — Authenticated document and bundle retrieval/deletion.
- `GET|POST /api/tasks` & `PATCH|DELETE /api/tasks/[id]` — Authenticated task CRUD.
- `POST /api/qa` — Rate-limited, prompt-injection-hardened Document Q&A with citation verification.

### 2.3 Core Domain Libraries (`src/lib/`)
- `document-parser.ts`: File metadata validation (10 MB max, PDF/TXT only), `unpdf` text extraction, whitespace normalization, and graceful handling of unreadable/scanned PDFs.
- `gemini.ts`: Server-only `@google/genai` client with 45s/30s timeouts, JSON mode, Zod validation, and untrusted-content boundaries.
- `verification.ts`: Deterministic quotation verification engine and unsupported-deadline sanitizer.
- `exporters.ts`: Pure serializers for RFC 5545 `.ics` calendars, RFC 4180 CSV, JSON, and Markdown checklists.
- `rate-limit.ts`: Sliding-window per-user/IP rate limiter.

### 2.4 Data & Security Layer (`supabase/migrations/0001_initial_schema.sql`, `src/middleware.ts`)
- Middleware (`src/middleware.ts`) refreshes Supabase sessions and protects `/dashboard`, `/upload`, `/documents`, `/tasks`, and `/settings`.
- PostgreSQL Row-Level Security (`auth.uid() = user_id`) enforces strict tenant isolation across all tables.
