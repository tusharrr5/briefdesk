'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Shield, XCircle } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, Card } from '@/components/ui/primitives';
import { useTheme, type ThemeMode } from '@/components/theme-provider';
import { isDemoModeClient, resetDemoBundles } from '@/lib/client-store';

interface HealthCapabilities {
  supabaseConfigured: boolean;
  geminiConfigured: boolean;
  geminiModel: string | null;
  demoModeEnabled: boolean;
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [caps, setCaps] = useState<HealthCapabilities | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => {
        setIsDemo(isDemoModeClient());
        setCaps(d.capabilities ?? null);
      })
      .catch(() => {
        setIsDemo(isDemoModeClient());
        setCaps(null);
      });
  }, []);

  const handleResetDemo = () => {
    resetDemoBundles();
    setResetMsg('Demo workspace reset to initial sample briefs.');
    setTimeout(() => setResetMsg(null), 3000);
  };

  return (
    <AppShell title="Settings" subtitle="Appearance, workspace mode, and backend integration status">
      <div className="mx-auto max-w-2xl space-y-6">
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-semibold">Appearance</h2>
          <div className="flex flex-wrap gap-2">
            {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
              <Button
                key={mode}
                variant={theme === mode ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setTheme(mode)}
                className="capitalize"
              >
                {mode}
              </Button>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <h2 className="text-sm font-semibold">Environment & service status</h2>
          </div>

          {caps ? (
            <ul className="space-y-2.5 text-xs">
              <li className="flex items-center justify-between">
                <span>Supabase Auth & PostgreSQL</span>
                <span className="inline-flex items-center gap-1 font-medium">
                  {caps.supabaseConfigured ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Configured
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-zinc-400" /> Not configured
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span>Google Gemini API</span>
                <span className="inline-flex items-center gap-1 font-medium">
                  {caps.geminiConfigured ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Configured (
                      {caps.geminiModel})
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-zinc-400" /> Not configured
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-center justify-between">
                <span>Current session mode</span>
                <span className="font-medium">
                  {isDemo ? 'Demo Mode (Browser LocalStorage)' : 'Authenticated Cloud Session'}
                </span>
              </li>
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">Checking backend health...</p>
          )}
        </Card>

        {isDemo && (
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold">Demo workspace data</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Restore the default Buildathon 2026 and Veridian Systems sample documents.
            </p>
            <Button variant="secondary" size="sm" onClick={handleResetDemo}>
              <RefreshCw className="h-3.5 w-3.5" />
              Reset demo data
            </Button>
            {resetMsg && <p className="text-xs text-emerald-700 dark:text-emerald-400">{resetMsg}</p>}
          </Card>
        )}
      </div>
    </AppShell>
  );
}
