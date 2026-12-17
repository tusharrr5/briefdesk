import Link from 'next/link';
import { BriefdeskLogo } from '@/components/brand-logo';
import { Button } from '@/components/ui/primitives';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4">
      <div className="max-w-sm w-full space-y-4 text-center">
        <div className="flex justify-center">
          <BriefdeskLogo />
        </div>
        <p className="font-mono text-xs text-muted">404 / NOT FOUND</p>
        <h1 className="text-lg font-semibold text-fg">Page not found</h1>
        <p className="text-xs text-muted">
          The document or route you requested does not exist or has been removed.
        </p>
        <div className="pt-2 flex justify-center gap-2">
          <Link href="/dashboard">
            <Button size="sm">Go to Dashboard</Button>
          </Link>
          <Link href="/">
            <Button variant="secondary" size="sm">
              Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
