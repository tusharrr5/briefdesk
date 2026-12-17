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
  Sun,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from './theme-provider';
import { BriefdeskLogo } from './brand-logo';
import { disableDemoCookie, isDemoModeClient } from '@/lib/client-store';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSupabaseEnv } from '@/lib/env';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/upload', label: 'New Document', icon: FilePlus2 },
  { href: '/documents', label: 'Documents', icon: Files },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  title,
  subtitle,
  actions,
  fullWidth = false,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  fullWidth?: boolean;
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
    <div className="flex h-full flex-col justify-between px-3 py-3.5">
      <div className="space-y-5">
        <div className="flex items-center justify-between px-2">
          <Link href="/" className="focus-visible:outline-2 focus-visible:outline-accent rounded">
            <BriefdeskLogo size="sm" />
          </Link>
        </div>

        <nav className="space-y-0.5" aria-label="Primary">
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
                  'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors',
                  active
                    ? 'bg-elevated text-fg'
                    : 'text-muted hover:bg-elevated/60 hover:text-fg'
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    active ? 'text-accent' : 'text-muted'
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1 border-t border-border pt-3">
        <div className="flex items-center justify-between px-2.5 py-1.5 text-[12px] text-muted">
          <span className="truncate font-medium text-fg">
            {isDemo ? 'Demo Workspace' : 'Cloud Account'}
          </span>
          <span className="h-2 w-2 rounded-full bg-accent shrink-0" />
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-muted transition-colors hover:bg-elevated/60 hover:text-fg cursor-pointer"
        >
          {resolvedTheme === 'dark' ? (
            <>
              <Sun className="h-4 w-4" />
              Light mode
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" />
              Dark mode
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-muted transition-colors hover:bg-elevated/60 hover:text-fg cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          {isDemo ? 'Exit demo' : 'Sign out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg text-fg">
      {/* Desktop Compact Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-[228px] lg:flex-col border-r border-border bg-surface">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-60 bg-surface border-r border-border">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-2.5 top-3 rounded-md p-1.5 text-muted hover:bg-elevated hover:text-fg"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[228px] flex flex-col min-w-0">
        {isDemo && (
          <div className="border-b border-border bg-elevated/70 px-4 py-1.5 text-[12px] text-muted flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="font-medium text-fg">Demo Mode</strong> — Changes are saved in your browser.{' '}
              <Link href="/login" className="text-accent hover:underline font-medium">
                Sign in with Supabase
              </Link>{' '}
              for cloud PostgreSQL persistence.
            </span>
          </div>
        )}

        <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-xs">
          <div
            className={cn(
              'mx-auto flex h-13 items-center justify-between gap-4 px-4 sm:px-6',
              fullWidth ? 'max-w-none' : 'max-w-6xl'
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-md border border-border p-1.5 text-muted hover:bg-elevated hover:text-fg"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex items-baseline gap-3">
                <h1 className="truncate text-[14px] font-semibold tracking-[-0.01em] text-fg">
                  {title}
                </h1>
                {subtitle && (
                  <p className="hidden sm:block truncate text-[12px] text-muted">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
          </div>
        </header>

        <main
          className={cn(
            'mx-auto w-full flex-1',
            fullWidth ? 'max-w-none' : 'max-w-6xl px-4 py-6 sm:px-6'
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
