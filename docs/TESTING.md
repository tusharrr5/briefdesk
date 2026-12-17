# Testing & Verification Report

## 1. Automated Test Suite (`Vitest`)

Command: `npm test`  
Configuration: `vitest.config.ts`

### Results (Observed)
- **Test Files:** 4 passed (4)
- **Total Tests:** 16 passed (16)
- **Duration:** ~300ms

| Test File | Tests | Scope Covered |
|---|---|---|
| `tests/verification.test.ts` | 4 passed | Exact quotation matching, whitespace/smart-quote normalization, fabricated quote detection, unsupported deadline clearing (`dueDateIso` nulled when quote lacks date signal), hallucinated URL filtering |
| `tests/document-parser.test.ts` | 5 passed | PDF/TXT metadata validation, rejection of unsupported file types/empty files/>10 MB files, whitespace normalization, word count, TXT parsing, graceful error on corrupted PDF bytes |
| `tests/exporters.test.ts` | 4 passed | JSON export schema, RFC 4180 CSV quote/comma escaping, Markdown checklist formatting, RFC 5545 ICS calendar generation (including skipping undated tasks) |
| `tests/schemas-and-ratelimit.test.ts` | 3 passed | Zod schema validation for AI plan/task/Q&A payloads, sliding-window rate limiter enforcement |

---

## 2. Static Analysis & Production Build

| Check | Command | Result |
|---|---|---|
| Type Checking | `npm run typecheck` (`tsc --noEmit`) | Passed (0 errors) |
| Linting | `npm run lint` (`eslint`) | Passed (0 errors, 0 warnings) |
| Production Build | `npm run build` (`next build`) | Passed (18/18 routes compiled and generated) |

---

## 3. Live Browser Verification (Chrome DevTools)

Verified against `npm run start` on `http://localhost:3000`:
1. **Landing Page (`/`):** Loaded cleanly with 0 console errors and 0 network errors.
2. **Demo Mode & Dashboard (`/dashboard`):** Clicking "Launch Interactive Demo" navigated to `/dashboard` and rendered real sample metrics (`2` documents, `6` pending, `1` completed, `14%` progress).
3. **Document Upload (`/upload`):** Pasted a test assignment brief (`"CS302 Systems Assignment"`) and extracted a verified action workspace.
4. **Document Workspace (`/documents/[id]`):** Verified Evidence Verification banner, toggled task completion (`0%` -> `100%`), and ran Document Q&A (`"What is the deadline for Raft?"`) returning a grounded answer with `Verified quote` citations.
5. **Task Manager (`/tasks`):** Verified status filters (`All`, `Pending`, `Completed`), deadline/priority sorting, and task persistence.
6. **Dark Theme:** Toggled theme in sidebar; dark palette applied cleanly.
7. **Mobile Responsiveness (`390x844`):** Verified no horizontal overflow and functional mobile navigation drawer.

---

## 4. Remaining Testing Limitations

- **Live Supabase RLS & Gemini API Integration:** End-to-end tests against a live Supabase project and live Gemini API key require populating `.env.local` with real project credentials; in this workspace, `.env.local` credentials were not provided, so live cloud persistence and Gemini API responses could not be executed against external services here.
- **Scanned Image-Only PDFs:** `unpdf` extracts embedded text streams from born-digital PDFs; image-only scanned PDFs without OCR text layers are intentionally rejected with a clear user-facing error (`422`).
