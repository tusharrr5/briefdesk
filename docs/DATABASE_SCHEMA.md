# Database Schema & Security Architecture

Database engine: **Supabase PostgreSQL**  
Migration file: [0001_initial_schema.sql](file:///Users/tusharbhojwani/Desktop/web_assignment_08/supabase/migrations/0001_initial_schema.sql)

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "has"
    AUTH_USERS ||--o{ DOCUMENTS : "owns"
    DOCUMENTS ||--|| DOCUMENT_ANALYSES : "has"
    DOCUMENTS ||--o{ TASKS : "generates"
    DOCUMENTS ||--o{ DOCUMENT_CONVERSATIONS : "has"
```

---

## 2. Tables

1. **`public.profiles`**
   - `id` (uuid, PK, FK -> `auth.users.id` ON DELETE CASCADE)
   - `email` (text, not null), `full_name` (text), `role_label` (text), `preferred_theme` (`light | dark | system`)
   - Auto-populated via `handle_new_user()` trigger on `auth.users` insert.

2. **`public.documents`**
   - `id` (uuid, PK), `user_id` (uuid, FK -> `auth.users.id` ON DELETE CASCADE)
   - `title`, `category`, `source_type` (`pdf | txt | pasted`), `file_name`, `file_size_bytes` (0..10 MB constraint), `raw_text`, `word_count`, `status` (`processing | ready | failed`), `error_message`
   - Indexed on `(user_id, created_at desc)` and `(user_id, category)`.

3. **`public.document_analyses`**
   - `id` (uuid, PK), `document_id` (uuid, UNIQUE FK -> `documents.id` ON DELETE CASCADE), `user_id` (uuid, FK -> `auth.users.id` ON DELETE CASCADE)
   - `executive_summary` (text)
   - Structured JSONB columns: `key_information`, `important_dates`, `deadlines`, `eligibility_criteria`, `deliverables`, `submission_instructions`, `relevant_links`, `ambiguous_requirements`, `verification_summary`
   - `model_name` (text)

4. **`public.tasks`**
   - `id` (uuid, PK), `document_id` (uuid, FK -> `documents.id` ON DELETE CASCADE), `user_id` (uuid, FK -> `auth.users.id` ON DELETE CASCADE)
   - `title`, `description`, `priority` (`low | medium | high | urgent`), `status` (`pending | completed`)
   - `due_date` (timestamptz, nullable), `due_date_label` (text, nullable)
   - `source_quote` (text, nullable), `verification_status` (`verified | partial | unverified | needs_review`), `verification_reason` (text, nullable)
   - `position` (integer), `completed_at` (timestamptz)
   - Indexed on `(user_id, status, due_date asc nulls last)` and `(document_id, position asc)`.

5. **`public.document_conversations`**
   - `id` (uuid, PK), `document_id` (uuid, FK -> `documents.id` ON DELETE CASCADE), `user_id` (uuid, FK -> `auth.users.id` ON DELETE CASCADE)
   - `role` (`user | assistant`), `content`, `citations` (jsonb), `insufficient_context` (boolean), `created_at`
   - Indexed on `(document_id, created_at asc)`.

---

## 3. Row-Level Security (RLS)

RLS is enabled on **all five tables**. Every `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policy enforces `auth.uid() = user_id` (or `auth.uid() = id` on `profiles`), preventing cross-user data access even if a document or task UUID is guessed.
