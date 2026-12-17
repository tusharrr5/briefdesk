# Briefdesk — From information to action

**Briefdesk** is an AI-powered document intelligence platform that converts unstructured academic and professional documents—assignments, hackathon briefs, college notices, and internship descriptions—into structured, evidence-verified action plans.

> **Assignment 8:** AI-Powered Startup Replication Challenge  
> **Author:** Tushar Bhojwani  
> **License:** MIT ([`LICENSE`](LICENSE))

---

## Problem Statement

Students, hackathon participants, internship applicants, and freelancers regularly receive dense multi-page PDFs and notices packed with deadlines, eligibility criteria, deliverables, and submission rules. Generic AI chatbots can summarize text, but they lack persistent task management, deterministic quotation verification, and structured calendar/CSV exports—and often hallucinate dates or requirements.

## Target Audience

- College and university students
- Hackathon participants
- Internship and job applicants
- Freelancers and independent builders
- Educational institutions

---

## Startup Inspiration & Open-Source Reference

- **Startup Inspiration:** [Unsiloed AI](https://www.ycombinator.com/companies/unsiloed-ai) (Y Combinator F25, co-founded by Aman Mishra and Adnan Abbas).
- **Verified Funding Reference:** $7.5 million seed round announced on November 18, 2026, led by Felicis ([TechCrunch](https://techcrunch.com/2026/11/18/felicis-leads-7-5m-bet-on-unsiloed-ai-to-make-enterprise-documents-usable-by-ai-agents/), [Business Standard](https://www.business-standard.com/companies/start-ups/unsiloed-ai-secures-7-5-million-in-seed-funding-to-scale-document-models-126112000702_1.html)).
- **Open-Source Reference Studied:** [Docling (`docling-project/docling`)](https://github.com/docling-project/docling) — MIT License.
- **Originality & Differentiation:** Briefdesk is inspired by the document intelligence problem rather than copied from Unsiloed AI. While Docling was studied for its layout-first intermediate representation, Briefdesk implements `unpdf` (MIT) in TypeScript for serverless Vercel execution and differentiates itself with an **Evidence Verification Engine**, an interactive **Action Workspace**, **Grounded Document Q&A**, and **ICS/CSV/JSON exports**. See [`docs/STARTUP_RESEARCH.md`](docs/STARTUP_RESEARCH.md).

---

## Key Features

- **Authentication & Data Isolation:** Supabase Auth (sign up, login, logout, protected routes) + PostgreSQL Row-Level Security (RLS) + clearly labeled Demo Mode.
- **Document Ingestion:** Drag-and-drop PDF (`.pdf`), Plain Text (`.txt`), and pasted text with 10 MB file size limit, type validation, and graceful handling of unreadable PDFs.
- **AI Document Intelligence:** Extracts title, category, executive summary, key information, important dates, deadlines, required tasks, eligibility criteria, deliverables, submission instructions, explicit links, and ambiguous requirements using Gemini JSON mode validated with Zod.
- **Evidence Verification Engine:** Deterministically verifies every extracted quotation against extracted document text (`verified`, `partial`, `needs_review`, `unverified`), clears unsupported deadlines rather than fabricating dates, and filters ungrounded URLs.
- **Action Workspace & Task Manager:** Task completion toggles, priority labels, deadline sorting, overdue indicators, progress percentage, custom task creation, editing, and deletion.
- **Grounded Document Q&A:** Answers questions strictly from document context with verified supporting citations, insufficient-context detection, and prompt-injection boundaries.
- **Exports:** JSON workspace export, RFC 4180 CSV task export, Markdown checklist copy, and RFC 5545 `.ics` calendar export.
- **Light & Dark Themes:** Neutral minimalist SaaS UI with emerald accents and responsive mobile navigation.

---

## Application Screenshots

*(Captured from the live running Next.js production server at `http://localhost:3000`)*

| Landing Page | Dashboard |
|---|---|
| ![Landing Page](docs/screenshots/01-landing.png) | ![Dashboard](docs/screenshots/02-dashboard.png) |

| Document Workspace & Grounded Q&A | Task Manager (Light & Dark Themes) |
|---|---|
| ![Document Workspace](docs/screenshots/03-workspace-qa.png) | ![Task Manager Dark](docs/screenshots/05-tasks-dark.png) |

| Mobile Responsive Dashboard (`390x844`) |
|---|
| ![Mobile Dashboard](docs/screenshots/06-mobile-dashboard.png) |

---

## Technology Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Next.js Server-Side API Routes
- **Database & Auth:** Supabase PostgreSQL + Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`) with Row-Level Security
- **AI & Validation:** Google Gemini API (`@google/genai`), Zod
- **PDF Parsing:** `unpdf` (MIT)
- **Testing:** Vitest (`vitest`)

---

## Architecture Overview

```mermaid
flowchart LR
    U[Browser Client] -->|PDF / TXT / Paste| API["/api/documents/analyze"]
    API -->|unpdf / UTF-8| PARSE[Document Parser]
    PARSE -->|Untrusted Wrapper| AI[Gemini API JSON Mode]
    AI -->|Zod Validation| VER[Evidence Verification Engine]
    VER -->|Verified Tasks + Brief| DB[(Supabase PostgreSQL + RLS)]
    U -->|Q&A| QA["/api/qa"]
    QA -->|Verified Citations| DB
    U -->|Export| EXP[ICS / CSV / JSON / Checklist]
```

For detailed documentation, see:
- [`docs/STARTUP_RESEARCH.md`](docs/STARTUP_RESEARCH.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/AI_IMPLEMENTATION.md`](docs/AI_IMPLEMENTATION.md)
- [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md)
- [`docs/TESTING.md`](docs/TESTING.md)
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- [`docs/EVALUATION.md`](docs/EVALUATION.md)
- [`docs/VIVA_GUIDE.md`](docs/VIVA_GUIDE.md)

---

## Local Installation

```bash
# 1. Clone the repository
git clone https://github.com/tusharrr5/briefdesk.git
cd briefdesk

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Edit .env.local with your Supabase URL/Anon Key and Gemini API Key
# (Or leave Demo Mode enabled to test locally without external keys)

# 4. Run database migration (if using Supabase)
# Execute supabase/migrations/0001_initial_schema.sql in your Supabase SQL Editor

# 5. Start development server
npm run dev
```

### Verification Commands

```bash
npm test       # Run Vitest unit & integration suite (16 tests)
npm run typecheck  # Run TypeScript compiler check
npm run lint   # Run ESLint
npm run build  # Build production bundle
```

---

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for step-by-step Vercel + Supabase + Gemini setup.

- **Live Application URL:** https://briefdesk-psi.vercel.app
- **Developer Portfolio URL:** https://tushar-bhojwani-portfolio.vercel.app
- **GitHub Repository:** https://github.com/tusharrr5/briefdesk

---

## Future Scope & Known Limitations

- **Scanned Image-Only PDFs:** Currently rejects image-only PDFs without an embedded text layer (`422` error); OCR integration (e.g., Tesseract or multimodal vision) is planned for future versions.
- **Distributed Rate Limiting:** Current rate limiter is in-memory per serverless instance; multi-region enforcement would use Redis/Upstash.
- **Semantic vs. Literal Verification:** Deterministic verification checks whether cited quotations appear in the extracted text; users should still review flagged items for semantic nuance.
