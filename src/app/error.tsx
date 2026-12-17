'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/primitives';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4">
      <div className="max-w-sm w-full space-y-3 text-center">
        <p className="font-mono text-xs text-red-600 dark:text-red-400">500 / ERROR</p>
        <h1 className="text-lg font-semibold text-fg">Something went wrong</h1>
        <p className="text-xs text-muted">
          {error.message || 'An unexpected error occurred while rendering this page.'}
        </p>
        <div className="pt-2">
          <Button size="sm" onClick={reset}>
            Try again
          </Button>
        </div>
      </div>
    </div>
  );
}
