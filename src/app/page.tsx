'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  FileText,
  ListChecks,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { BriefdeskLogo } from '@/components/brand-logo';
import { Button, Surface } from '@/components/ui/primitives';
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
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      {/* Minimal Navigation */}
      <header className="sticky top-0 z-20 border-b border-border bg-bg/90 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <BriefdeskLogo />
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              className="rounded-md p-2 text-muted hover:bg-elevated hover:text-fg cursor-pointer"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-5xl px-4 pt-16 pb-12 sm:px-6 sm:pt-24 sm:pb-16">
          <div className="max-w-2xl space-y-5">
            <h1 className="text-3xl font-semibold tracking-[-0.025em] text-fg sm:text-[44px] sm:leading-[1.12]">
              Turn documents into decisions.
            </h1>
            <p className="text-base text-muted sm:text-[17px] leading-relaxed">
              Extract deadlines, understand requirements, and turn any document into a clear action
              plan.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link href="/signup">
                <Button size="lg">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="lg"
                onClick={handleTryDemo}
                disabled={enteringDemo}
              >
                {enteringDemo ? 'Opening Demo...' : 'Try Demo'}
              </Button>
            </div>
          </div>

          {/* Product Preview Frame */}
          <div className="mt-12 overflow-hidden rounded-xl border border-border bg-surface">
            <div className="flex items-center gap-1.5 border-b border-border bg-elevated/60 px-3.5 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-border" />
              <span className="h-2.5 w-2.5 rounded-full bg-border" />
              <span className="h-2.5 w-2.5 rounded-full bg-border" />
              <span className="ml-2 text-[11px] font-mono text-muted">
                briefdesk / documents / workspace
              </span>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/preview-workspace.png"
              alt="Briefdesk split-pane document analysis workspace"
              className="w-full h-auto block"
            />
          </div>
        </section>

        {/* Three-Step Workflow */}
        <section className="border-t border-border bg-surface">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
            <div className="mb-8">
              <h2 className="text-lg font-semibold tracking-[-0.015em]">How Briefdesk works</h2>
              <p className="mt-1 text-sm text-muted">
                A structured pipeline from raw PDFs and notices to verified execution.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-3">
              <div className="space-y-2 border-t border-border pt-4">
                <div className="flex items-center gap-2 text-xs font-mono text-accent">
                  <FileText className="h-3.5 w-3.5" />
                  <span>01 / INGEST</span>
                </div>
                <h3 className="text-sm font-semibold">Upload PDF, TXT, or paste text</h3>
                <p className="text-[13px] text-muted leading-relaxed">
                  Server-side parsing extracts clean text from assignments, hackathon briefs,
                  notices, and internship descriptions.
                </p>
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                <div className="flex items-center gap-2 text-xs font-mono text-accent">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>02 / VERIFY</span>
                </div>
                <h3 className="text-sm font-semibold">Deterministic quote verification</h3>
                <p className="text-[13px] text-muted leading-relaxed">
                  Every extracted task and deadline is matched against the source document.
                  Ungrounded dates are cleared rather than guessed.
                </p>
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                <div className="flex items-center gap-2 text-xs font-mono text-accent">
                  <ListChecks className="h-3.5 w-3.5" />
                  <span>03 / ACT</span>
                </div>
                <h3 className="text-sm font-semibold">Manage tasks &amp; export</h3>
                <p className="text-[13px] text-muted leading-relaxed">
                  Track priorities, ask citation-backed Q&amp;A questions, and export to ICS
                  calendars, CSV, or JSON.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Evidence Verification Showcase */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div className="space-y-3">
                <p className="text-xs font-mono uppercase tracking-wider text-accent">
                  Evidence Verification Engine
                </p>
                <h2 className="text-xl font-semibold tracking-[-0.015em]">
                  Never act on a hallucinated deadline.
                </h2>
                <p className="text-sm text-muted leading-relaxed">
                  Briefdesk separates semantic extraction from deterministic verification. Each
                  extracted obligation carries its verbatim source quotation and verification status,
                  and can be inspected side-by-side against the original text.
                </p>
                <ul className="space-y-2 pt-2 text-[13px] text-fg">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-accent shrink-0" />
                    Normalized substring and token-overlap matching
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-accent shrink-0" />
                    Automatic clearing of ungrounded ISO dates
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-accent shrink-0" />
                    Prompt-injection boundaries on uploaded document text
                  </li>
                </ul>
              </div>

              <Surface className="p-5 space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-border pb-2.5 text-muted">
                  <span>verification.ts</span>
                  <span className="text-accent">deterministic check</span>
                </div>
                <div className="space-y-2 text-[12px] leading-relaxed">
                  <div className="rounded bg-elevated p-2.5">
                    <span className="text-muted">Source:</span>{' '}
                    <span className="text-fg">
                      &ldquo;Team Registration Deadline: December 22, 2026 at 11:59 PM IST&rdquo;
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-muted">Quotation match</span>
                    <span className="text-accent font-medium">verified (exact)</span>
                  </div>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-muted">Date signal in quote</span>
                    <span className="text-accent font-medium">2026-12-22</span>
                  </div>
                </div>
              </Surface>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-muted sm:px-6">
          <span>Briefdesk — From information to action</span>
          <span>Built by Tushar Bhojwani</span>
        </div>
      </footer>
    </div>
  );
}
