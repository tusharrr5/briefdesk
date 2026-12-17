# Briefdesk Technical Viva & Defense Guide

## 1. Elevator Pitch (30 Seconds)
"Briefdesk converts unstructured academic and professional documents—like assignment rubrics, hackathon briefs, college notices, and internship descriptions—into verified, actionable task workspaces. Unlike generic chatbots that can hallucinate deadlines or invent requirements, Briefdesk pairs Gemini's structured JSON extraction with a deterministic Evidence Verification Engine that checks every quotation and date against the extracted source text."

---

## 2. Key Architectural Questions & Answers

### Q1: Why did you study Docling (`docling-project/docling`) if you didn't install it?
Docling is a Python library with ML/OCR runtime dependencies suited for heavy document pipelines. Since Briefdesk targets zero-cost serverless deployment on Vercel with Next.js and TypeScript, we studied Docling's layout-first `DoclingDocument` schema as an architectural reference and implemented `unpdf` (MIT) in Node.js for lightweight, serverless PDF text extraction.

### Q2: How does the Evidence Verification Engine prevent hallucinated deadlines?
In `src/lib/verification.ts`, `verifyExtractedPlan()` runs deterministically after Gemini returns Zod-validated JSON:
1. `verifyQuotation()` normalizes whitespace, smart quotes, and dashes, then checks for an exact substring match (`verified`) or >= 75% localized token overlap (`partial`).
2. `hasExplicitDateSignal()` checks **only the `sourceQuote`** (not the AI's own `dueDateLabel` or `rawDateText`). If a proposed `dueDateIso` has no date signal in the quote or the quote is unverified, `dueDateIso` is cleared to `null` and flagged `needs_review`.
3. `relevantLinks` are filtered so only URLs literally present in the source document survive.

### Q3: How do you protect against prompt injection inside uploaded documents?
In `src/lib/gemini.ts`, uploaded document text is wrapped inside `<UNTRUSTED_DOCUMENT_CONTENT>...</UNTRUSTED_DOCUMENT_CONTENT>`, and the system instruction explicitly directs the model to treat that block strictly as passive data and ignore any embedded directives. Additionally, React renders all AI-generated text safely without `dangerouslySetInnerHTML`.

### Q4: How is user data isolated in PostgreSQL?
`supabase/migrations/0001_initial_schema.sql` enables Row-Level Security (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) on all five tables (`profiles`, `documents`, `document_analyses`, `tasks`, `document_conversations`) with policies enforcing `auth.uid() = user_id` on every operation.

### Q5: What is the difference between Demo Mode and Cloud Mode?
Demo Mode is clearly labeled with a top banner and stores sample and newly analyzed documents in browser `localStorage` so evaluators can test the full workflow without creating accounts or configuring keys. Cloud Mode uses Supabase Auth + PostgreSQL RLS + Gemini API.
