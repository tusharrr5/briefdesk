'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { BriefdeskLogo } from '@/components/brand-logo';
import { Button, Surface } from '@/components/ui/primitives';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSupabaseEnv, isDemoModeEnabled } from '@/lib/env';
import { disableDemoCookie, enableDemoCookie } from '@/lib/client-store';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const supabaseReady = getSupabaseEnv().isConfigured;
  const demoAllowed = isDemoModeEnabled();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!supabaseReady) {
      setError('Supabase is not configured in this environment. Use Demo Mode below or configure .env.local.');
      return;
    }

    setLoading(true);
    try {
      await disableDemoCookie();
      const supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        setError(authError.message);
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setLoading(true);
    try {
      await enableDemoCookie();
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4 py-12">
      <div className="w-full max-w-[380px] space-y-6">
        <div className="space-y-2">
          <Link href="/" className="inline-block">
            <BriefdeskLogo />
          </Link>
          <h1 className="text-xl font-semibold tracking-[-0.015em] text-fg pt-2">
            Sign in to Briefdesk
          </h1>
          <p className="text-[13px] text-muted">
            Access your analyzed documents, verified tasks, and deadlines.
          </p>
        </div>

        <Surface className="p-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50/70 p-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="email" className="block text-xs font-medium text-fg">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full rounded-md border border-border bg-bg px-3 py-2 text-[13px] text-fg outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="password" className="block text-xs font-medium text-fg">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-border bg-bg px-3 py-2 text-[13px] text-fg outline-none focus:border-accent"
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </form>

          {demoAllowed && (
            <>
              <div className="relative flex items-center py-0.5">
                <div className="grow border-t border-border" />
                <span className="mx-2.5 text-[11px] text-muted">or</span>
                <div className="grow border-t border-border" />
              </div>

              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={handleDemo}
                disabled={loading}
              >
                Try Demo Workspace
              </Button>
            </>
          )}
        </Surface>

        <p className="text-center text-xs text-muted">
          No account yet?{' '}
          <Link href="/signup" className="font-medium text-accent hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-bg" />}>
      <LoginFormContent />
    </Suspense>
  );
}
