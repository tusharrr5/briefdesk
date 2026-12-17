import React from 'react';
import { cn } from '@/lib/utils';

export function BriefdeskLogo({
  showWordmark = true,
  size = 'md',
  className,
}: {
  showWordmark?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const iconSize = size === 'sm' ? 20 : 22;

  return (
    <span className={cn('inline-flex items-center gap-2 select-none', className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2.5"
          y="2.5"
          width="19"
          height="19"
          rx="5"
          className="fill-accent"
        />
        <path
          d="M7.5 8.5H16.5M7.5 12H13"
          stroke="var(--accent-fg)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M8.5 16L10.5 18L15.5 13"
          stroke="var(--accent-fg)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span className="text-[14px] font-semibold tracking-[-0.015em] text-fg">
          Briefdesk
        </span>
      )}
    </span>
  );
}
