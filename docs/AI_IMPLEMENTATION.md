# AI Implementation & Evidence Verification

## 1. Design Philosophy

LLMs are probabilistic text generators; they excel at semantic synthesis (summarizing requirements, identifying tasks) but can hallucinate dates, invent URLs, or paraphrase quotations. Briefdesk separates **semantic extraction** (handled by Gemini) from **evidence verification** (handled deterministically in TypeScript).

---

## 2. Structured Extraction Pipeline (`src/lib/gemini.ts`)

1. **Server-Side Isolation:** `GEMINI_API_KEY` is read exclusively in server-side modules (`src/lib/env.ts`, `src/lib/gemini.ts`) and never exposed to client bundles.
2. **Prompt-Injection Defense:** Document text is wrapped in `<UNTRUSTED_DOCUMENT_CONTENT>...</UNTRUSTED_DOCUMENT_CONTENT>` with explicit system instructions to treat the contents strictly as passive data and ignore embedded directives.
3. **JSON Mode & Timeout:** Requests use `responseMimeType: 'application/json'`, `temperature: 0.1`, and a 45-second timeout guard (`30s` for Q&A).
4. **Zod Schema Validation (`src/lib/schemas.ts`):** Raw model output is parsed and validated against `ExtractedDocumentPlanSchema` before any database write or UI rendering.

---

## 3. Deterministic Evidence Verification Engine (`src/lib/verification.ts`)

Every extracted item passes through `verifyExtractedPlan(plan, rawText)`:

1. **Text Normalization:** Smart quotes, em/en dashes, and irregular PDF line breaks are normalized to canonical whitespace and ASCII equivalents.
2. **Quotation Matching (`verifyQuotation`):**
   - `verified`: Exact normalized substring match found in the extracted document text.
   - `partial`: At least 75% token overlap within a localized sliding window (accounts for minor PDF extraction artifacts); flagged for user review.
   - `unverified` / `needs_review`: Empty quotation or no match found in the source document.
3. **Unsupported Deadline Guard:**
   - If the AI proposes a `dueDateIso` on a task or deadline, Briefdesk checks `hasExplicitDateSignal(sourceQuote)` using **only the source quotation** (not AI-generated labels).
   - If the quotation lacks an explicit date signal or is unverified, `dueDateIso` is cleared to `null` and the item is flagged `needs_review` so Briefdesk never fabricates deadlines.
4. **Link Grounding:** Extracted URLs in `relevantLinks` are retained only if the URL string literally appears in the normalized source text.

> **Important Distinction:** Quotation verification proves that the cited text exists in the extracted document. It does **not** guarantee semantic correctness of the AI's interpretation; Briefdesk surfaces this disclaimer directly in the workspace banner.

---

## 4. Grounded Document Q&A (`answerDocumentQuestionWithGemini`)

- Answers are restricted to `<UNTRUSTED_DOCUMENT_CONTENT>` and recent conversation turns.
- When the document lacks sufficient information, the model sets `insufficientContext: true` and the UI displays an explicit warning badge.
- Every returned citation is checked with `verifyQuotation(quote, rawText)` before display.
