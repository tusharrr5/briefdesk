'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  CheckSquare,
  FilePlus2,
  Files,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from './theme-provider';
import { disableDemoCookie, isDemoModeClient } from '@/lib/client-store';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSupabaseEnv } from '@/lib/env';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/upload', label: 'Upload Brief', icon: FilePlus2 },
  { href: '/documents', label: 'All Documents', icon: Files },
  { href: '/tasks', label: 'Task Manager', icon: CheckSquare },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setIsDemo(isDemoModeClient()));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  const handleSignOut = async () => {
    if (isDemoModeClient()) {
      await disableDemoCookie();
      router.push('/login');
      return;
    }
    const { isConfigured } = getSupabaseEnv();
    if (isConfigured) {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    }
    router.push('/login');
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <Link href="/" className="flex items-center gap-2.5 px-2 py-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white font-semibold text-sm">
            B
          </div>
          <div>
            <span className="block text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Briefdesk
            </span>
            <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
              Information to action
            </span>
          </div>
        </Link>

        <nav className="space-y-1" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100 cursor-pointer"
        >
          {resolvedTheme === 'dark' ? (
            <>
              <Sun className="h-4 w-4" />
              Light theme
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" />
              Dark theme
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          {isDemo ? 'Exit Demo Mode' : 'Sign out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-zinc-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {isDemo && (
          <div className="border-b border-amber-200 bg-amber-50/90 px-4 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>Demo Mode Active:</strong> Sample documents and changes are stored in your browser.{' '}
                <Link href="/login" className="underline font-medium">
                  Sign in with Supabase
                </Link>{' '}
                for cloud PostgreSQL persistence.
              </span>
            </div>
          </div>
        )}

        <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/90 backdrop-blur-xs dark:border-zinc-800 dark:bg-zinc-950/90">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-lg border border-zinc-200 p-2 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                  {title}
                </h1>
                {subtitle && (
                  <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
