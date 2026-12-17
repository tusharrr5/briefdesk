import { NextResponse } from 'next/server';
import { isDemoModeEnabled } from '@/lib/env';

export async function POST() {
  if (!isDemoModeEnabled()) {
    return NextResponse.json({ error: 'Demo mode is disabled.' }, { status: 403 });
  }
  const response = NextResponse.json({ ok: true, demoMode: true });
  response.cookies.set('briefdesk_demo', '1', {
    path: '/',
    httpOnly: false,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true, demoMode: false });
  response.cookies.delete('briefdesk_demo');
  return response;
}
