# Deployment Guide (Vercel + Supabase + Gemini)

## 1. Prerequisites

- A **Supabase** project (free tier works)
- A **Google AI Studio** API key for Gemini (`GEMINI_API_KEY`)
- A **Vercel** account connected to your GitHub repository

---

## 2. Database Setup (Supabase)

1. Open your Supabase project dashboard -> **SQL Editor**.
2. Paste and execute the full contents of [`supabase/migrations/0001_initial_schema.sql`](file:///Users/tusharbhojwani/Desktop/web_assignment_08/supabase/migrations/0001_initial_schema.sql).
3. Verify in **Table Editor** that `profiles`, `documents`, `document_analyses`, `tasks`, and `document_conversations` exist with **RLS enabled**.
4. In **Authentication -> Providers**, ensure **Email** provider is enabled.

---

## 3. Environment Variables

Configure these environment variables in `.env.local` (for local dev) and in **Vercel -> Project Settings -> Environment Variables**:

| Variable | Scope | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Server | Your Supabase anonymous public key |
| `GEMINI_API_KEY` | **Server Only** | Your Google Gemini API key (never prefix with `NEXT_PUBLIC_`) |
| `GEMINI_MODEL` | Server Only | Optional, defaults to `gemini-2.5-flash` |
| `NEXT_PUBLIC_APP_URL` | Client & Server | Your deployed Vercel URL (e.g., `https://briefdesk.vercel.app`) |
| `NEXT_PUBLIC_DEMO_MODE_ENABLED` | Client & Server | `true` to allow Demo Mode, or `false` to require Supabase Auth |

---

## 4. Vercel Deployment Steps

1. Push the repository to GitHub (`tusharrr5/briefdesk`).
2. In Vercel, click **Add New -> Project** and import `tusharrr5/briefdesk`.
3. Framework Preset: **Next.js** (auto-detected).
4. Add the environment variables listed above.
5. Click **Deploy**.
6. Once deployed, verify `/api/health` returns `supabaseConfigured: true` and `geminiConfigured: true`, then test Sign Up -> Upload PDF -> Verify Quotes -> Toggle Task -> Refresh Page.
