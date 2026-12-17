'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Shield, XCircle } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, Surface } from '@/components/ui/primitives';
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
    setResetMsg('Demo workspace reset to initial sample documents.');
    setTimeout(() => setResetMsg(null), 3000);
  };

  return (
    <AppShell title="Settings" subtitle="Appearance, workspace mode, and service status">
      <div className="mx-auto max-w-2xl space-y-5">
        <Surface className="p-5 space-y-3">
          <h2 className="text-[13px] font-semibold text-fg">Appearance</h2>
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
        </Surface>

        <Surface className="p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-accent" />
            <h2 className="text-[13px] font-semibold text-fg">Service &amp; environment status</h2>
          </div>

          {caps ? (
            <div className="divide-y divide-border text-xs">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted">Supabase Auth &amp; PostgreSQL</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                  {caps.supabaseConfigured ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-accent" /> Configured
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-muted" /> Not configured
                    </>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted">Google Gemini API</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                  {caps.geminiConfigured ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-accent" /> Configured (
                      {caps.geminiModel})
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-muted" /> Not configured
                    </>
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-muted">Session mode</span>
                <span className="font-medium text-fg">
                  {isDemo ? 'Demo Mode (Browser LocalStorage)' : 'Authenticated Cloud Session'}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted">Checking service health...</p>
          )}
        </Surface>

        {isDemo && (
          <Surface className="p-5 space-y-3">
            <h2 className="text-[13px] font-semibold text-fg">Demo workspace data</h2>
            <p className="text-xs text-muted">
              Restore the default Buildathon 2026 and Veridian Systems sample documents.
            </p>
            <Button variant="secondary" size="sm" onClick={handleResetDemo}>
              <RefreshCw className="h-3.5 w-3.5" />
              Reset demo data
            </Button>
            {resetMsg && <p className="text-xs text-accent">{resetMsg}</p>}
          </Surface>
        )}
      </div>
    </AppShell>
  );
}
