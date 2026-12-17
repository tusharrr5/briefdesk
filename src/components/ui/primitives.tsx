import React from 'react';
import { cn } from '@/lib/utils';
import type { TaskPriority, VerificationStatus } from '@/lib/types';
import { AlertTriangle, Check, HelpCircle, ShieldAlert } from 'lucide-react';

export function Surface({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-surface',
        className
      )}
    >
      {children}
    </div>
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg';
}) {
  const variants = {
    primary:
      'bg-accent text-accent-fg hover:opacity-90 active:opacity-85',
    secondary:
      'border border-border bg-surface text-fg hover:bg-elevated active:bg-elevated/80',
    ghost:
      'text-muted hover:bg-elevated hover:text-fg',
    danger:
      'border border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100/80 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/60',
  };
  const sizes = {
    xs: 'h-7 px-2.5 text-xs rounded-md',
    sm: 'h-8 px-3 text-xs rounded-md',
    md: 'h-9 px-3.5 text-[13px] rounded-md',
    lg: 'h-10 px-4 text-sm rounded-lg',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-45 cursor-pointer whitespace-nowrap',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function VerificationBadge({
  status,
  compact = false,
}: {
  status: VerificationStatus;
  compact?: boolean;
}) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium bg-accent-soft text-accent">
        <Check className="h-3 w-3" />
        {compact ? 'Verified' : 'Verified quote'}
      </span>
    );
  }
  if (status === 'partial') {
    return (
      <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium bg-amber-500/10 text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-3 w-3" />
        Partial
      </span>
    );
  }
  if (status === 'needs_review') {
    return (
      <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium bg-amber-500/10 text-amber-700 dark:text-amber-300">
        <HelpCircle className="h-3 w-3" />
        Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium bg-red-500/10 text-red-700 dark:text-red-300">
      <ShieldAlert className="h-3 w-3" />
      Unverified
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const dotColors: Record<TaskPriority, string> = {
    urgent: 'bg-red-500',
    high: 'bg-amber-500',
    medium: 'bg-zinc-400 dark:bg-zinc-500',
    low: 'bg-zinc-300 dark:bg-zinc-600',
  };

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium capitalize text-muted">
      <span className={cn('h-1.5 w-1.5 rounded-full', dotColors[priority])} />
      {priority}
    </span>
  );
}
