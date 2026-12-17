'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileSearch,
  FileText,
  MessageSquareQuote,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { useTheme } from '@/components/theme-provider';
import { enableDemoCookie } from '@/lib/client-store';

export default function LandingPage() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [enteringDemo, setEnteringDemo] = useState(false);

  const handleTryDemo = async () => {
    setEnteringDemo(true);
    try {
      await enableDemoCookie();
      router.push('/dashboard');
    } finally {
      setEnteringDemo(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Top Bar */}
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white font-semibold text-sm">
              B
            </div>
            <span className="text-base font-semibold tracking-tight">Briefdesk</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Evidence-verified document intelligence
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-5xl leading-[1.12]">
              From information to action.
            </h1>

            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
              Upload an assignment rubric, hackathon brief, college notice, or internship
              description. Briefdesk extracts structured tasks, deadlines, and deliverables—and
              deterministically verifies every quotation against the source document.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button size="lg" onClick={handleTryDemo} disabled={enteringDemo}>
                {enteringDemo ? 'Opening Demo Workspace...' : 'Launch Interactive Demo'}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Link href="/login">
                <Button variant="secondary" size="lg">
                  Sign in to Cloud Workspace
                </Button>
              </Link>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Demo Mode runs immediately in your browser with sample briefs. Sign in with Supabase
              for persistent PostgreSQL storage.
            </p>
          </div>
        </section>

        {/* Core Workflow Pillars */}
        <section className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950/50">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="mb-8">
              <h2 className="text-xl font-semibold tracking-tight">
                Built for accuracy over guesswork
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Designed for students, hackathon teams, applicants, and freelancers who cannot
                afford missed deadlines or hallucinated requirements.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Card className="p-5 space-y-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <FileText className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold">PDF, TXT & Text Ingestion</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Server-side PDF parsing and schema-validated Gemini extraction convert dense
                  briefs into structured summaries, eligibility rules, and deliverables.
                </p>
              </Card>

              <Card className="p-5 space-y-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <FileSearch className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold">Evidence Verification Engine</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Every extracted task and deadline is matched deterministically against the source
                  text. Unsupported quotes or ungrounded dates are flagged for review.
                </p>
              </Card>

              <Card className="p-5 space-y-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold">Actionable Task Workspace</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Manage priorities, completion status, overdue indicators, and document checklists
                  backed by PostgreSQL Row-Level Security.
                </p>
              </Card>

              <Card className="p-5 space-y-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <MessageSquareQuote className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold">Grounded Document Q&A</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Ask follow-up questions with prompt-injection boundaries, verified citations, and
                  explicit insufficient-context reporting.
                </p>
              </Card>

              <Card className="p-5 space-y-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CalendarClock className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold">ICS, CSV & JSON Exports</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Export dated tasks directly into calendar `.ics` files, download CSV/JSON
                  reports, or copy structured checklists in one click.
                </p>
              </Card>

              <Card className="p-5 space-y-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold">Private & Isolated by Default</h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Supabase Auth and PostgreSQL RLS policies enforce strict per-user document,
                  analysis, task, and conversation isolation.
                </p>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-zinc-500 dark:text-zinc-400 sm:px-6">
          <span>Briefdesk — AI-Powered Document Intelligence Platform</span>
          <span>Built by Tushar Bhojwani · Assignment 8</span>
        </div>
      </footer>
    </div>
  );
}
