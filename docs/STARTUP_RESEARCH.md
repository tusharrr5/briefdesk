# Startup & Open-Source Ecosystem Research

## 1. Startup Overview

**Unsiloed AI** is a San Francisco-based startup (Y Combinator Fall 2025 batch) building document intelligence infrastructure and APIs that convert complex, unstructured enterprise documents into structured, machine-readable formats (such as JSON and Markdown) for large language models (LLMs) and AI agents.

Rather than treating documents as flat text strings, Unsiloed AI focuses on layout-aware, multimodal parsing with source traceability so downstream AI workflows can consume tables, charts, and irregular layouts without losing structural context.

---

## 2. Founders

Unsiloed AI was co-founded by former IIT Kharagpur classmates:

- **Aman Mishra (CEO):** Repeat founder who previously built trading systems and AI copilots for financial institutions.
- **Adnan Abbas (CTO):** Engineer and researcher focused on multimodal AI models and autonomous systems.

---

## 3. Funding Announcement and Evidence

- **Round:** $7.5 million Seed Round
- **Announcement Date:** November 18, 2026
- **Lead Investor:** Felicis
- **Participating Investors:** Y Combinator, Orange Collective, Uncorrelated Ventures, and angel investors including Aarthi Ramamurthy and Beth Turner.
- **Stated Use of Funds:** Scaling document parsing models, expanding engineering and research teams, and supporting cloud, on-premises, and air-gapped enterprise deployments.

*(Verified via TechCrunch, Business Standard, and Y Combinator company directory; see Section 12.)*

---

## 4. Problem Statement

Modern organizations and individuals depend on unstructured documents—PDFs, scanned notices, contracts, financial filings, academic briefs, and multi-column specifications—to drive critical decisions. Traditional OCR and naive text-extraction pipelines break reading order, flatten tables, and discard visual hierarchy. When fed to probabilistic LLMs without structural grounding or source verification, these pipelines frequently hallucinate dates, invent obligations, or miss critical line items.

---

## 5. Target Market

### Unsiloed AI's Target Market
Unsiloed AI targets accuracy-sensitive enterprise sectors where document errors carry financial, legal, or compliance risk:
- Financial services (loan files, financial statements)
- Legal (contracts, regulatory filings)
- Insurance (claims processing)
- Healthcare (medical records)

### Briefdesk's Target Market
Briefdesk applies the same underlying document-intelligence problem to an accessible, everyday productivity domain:
- College and university students (syllabi, assignment rubrics, academic notices)
- Hackathon participants (problem statements, judging criteria, submission rules)
- Internship and job applicants (role descriptions, eligibility checklists, deadlines)
- Freelancers (client briefs, statements of work, deliverables)
- Educational institutions (distributing structured action plans from notices)

---

## 6. Business Model

- **Unsiloed AI:** B2B developer API and enterprise infrastructure licensing, supporting cloud APIs as well as VPC, on-premises, and air-gapped deployments for regulated industries.
- **Briefdesk (Product Concept):** Freemium SaaS web application for students and independent professionals, with a free tier for standard document analysis and task tracking, and potential institutional/team plans for universities, hackathons, and career centers.

---

## 7. Technical Approach

### Unsiloed AI's Approach
According to public reporting and company profiles, Unsiloed AI combines:
- Computer vision and OCR with dual-stream vision models
- Heat-map-based chunking to preserve spatial layout
- Deterministic output formatting (JSON / Markdown) with source traceability to mitigate hallucinations

### Briefdesk's Approach
Briefdesk implements a lightweight, serverless-friendly pipeline tailored for Next.js and Vercel:
1. **Deterministic Text Extraction:** Server-side PDF text extraction and UTF-8 plain-text ingestion with strict file-type and size validation.
2. **Schema-Validated AI Extraction:** Google Gemini API prompted to return strict JSON matching a Zod schema, treating document content strictly as untrusted data.
3. **Deterministic Evidence Verification Engine:** Every extracted task, deadline, and key claim is checked deterministically against the extracted document text via normalized substring/token matching. Unverified or missing quotations are flagged as `needs_review` rather than silently trusted, and missing deadlines are never fabricated.
4. **Actionable Workspace & Grounded Q&A:** Extracted outputs are persisted in PostgreSQL with Row-Level Security (RLS) and transformed into an interactive task manager, calendar/CSV/JSON exporter, and citation-backed Q&A assistant.

---

## 8. Open-Source Ecosystem Research

### Reference Studied: Docling (`docling-project/docling`)
- **Repository:** https://github.com/docling-project/docling
- **License:** MIT License (note: individual pre-trained models used by Docling carry their respective package licenses)
- **Capabilities Studied:**
  - Layout and reading-order analysis (headings, paragraphs, sections)
  - Table structure recognition and formula/code block detection
  - Unified `DoclingDocument` intermediate representation exporting to JSON, Markdown, and HTML
  - Support for both born-digital PDFs and scanned PDFs via pluggable OCR engines (e.g., EasyOCR, Tesseract)

### Studied vs. Implemented Distinction
| Technology | Role in Briefdesk | Reason |
|---|---|---|
| **Docling (`docling-project/docling`, MIT)** | **Studied (Reference Only)** | Docling is a Python-based library requiring heavier local/ML runtime dependencies. Studying its `DoclingDocument` schema and layout-first philosophy informed Briefdesk's structured intermediate representation and verification design. |
| **`unpdf` (MIT)** | **Implemented Dependency** | Lightweight, serverless-compatible TypeScript/JavaScript PDF text parser that runs natively inside Next.js API routes on Vercel without Python runtimes or paid container infrastructure. |
| **Zod (MIT)** | **Implemented Dependency** | Runtime schema validation for structured AI JSON responses and API request payloads. |

---

## 9. Market Opportunity

As AI assistants shift from conversational chat interfaces to action-oriented workflows, the bottleneck is rarely text generation—it is **reliable ingestion and verification** of real-world documents. While enterprise document AI addresses high-compliance verticals (finance, healthcare, legal), millions of students, applicants, and freelancers still manually read multi-page PDFs to copy deadlines into calendars and checklists. Bridging document intelligence directly into a verified task workspace addresses this everyday gap.

---

## 10. Existing Alternatives

1. **Generic LLM Chatbots (ChatGPT, Claude, Gemini Web):** Capable of summarizing pasted text, but lack persistent task state, deterministic quotation verification, structured export (ICS/CSV), and per-user document history.
2. **Traditional PDF Readers & Note Apps (Adobe Acrobat, Notion):** Strong for reading and manual note-taking, but require manual extraction of deadlines, eligibility rules, and action items.
3. **Enterprise Document AI APIs (Unsiloed AI, AWS Textract, Azure Document Intelligence):** Developer-facing APIs optimized for enterprise pipelines rather than end-user action workspaces.

---

## 11. Inspiration vs. Differentiation

> **Clear Attribution:** Briefdesk is **inspired by the document intelligence problem** highlighted by Unsiloed AI and open-source efforts like Docling—specifically the challenge of turning messy, unstructured documents into reliable structured data. Briefdesk is **not copied from Unsiloed AI**; it does not replicate Unsiloed AI's proprietary vision models, enterprise APIs, or infrastructure.

Briefdesk differentiates itself through:
1. **End-User Action Workspace:** Goes beyond JSON extraction to provide a persistent task manager with priorities, completion tracking, overdue indicators, and ICS/CSV/JSON exports.
2. **Deterministic Evidence Verification Engine:** Separates *semantic extraction* (AI) from *quotation verification* (deterministic code), flagging unsupported claims or missing deadlines for human review instead of fabricating confidence scores.
3. **Prompt-Injection Defense in Document Q&A:** Treats uploaded document text as untrusted data and grounds answers in verifiable source quotations.
4. **Accessible Academic & Career Focus:** Tailored specifically for assignments, hackathon briefs, college notices, and internship descriptions.

---

## 12. Verified References

1. **Y Combinator Company Profile — Unsiloed AI:** https://www.ycombinator.com/companies/unsiloed-ai
2. **TechCrunch (November 18, 2026):** *Felicis leads $7.5M bet on Unsiloed AI to make enterprise documents usable by AI agents* — https://techcrunch.com/2026/11/18/felicis-leads-7-5m-bet-on-unsiloed-ai-to-make-enterprise-documents-usable-by-ai-agents/
3. **Business Standard (November 20, 2026):** *Unsiloed AI secures $7.5 million in seed funding to scale document models* — https://www.business-standard.com/companies/start-ups/unsiloed-ai-secures-7-5-million-in-seed-funding-to-scale-document-models-126112000702_1.html
4. **Docling Open-Source Repository (MIT License):** https://github.com/docling-project/docling
