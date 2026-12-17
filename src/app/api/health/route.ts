import { NextResponse } from 'next/server';
import { getGeminiEnv, getSupabaseEnv, isDemoModeEnabled } from '@/lib/env';

export async function GET() {
  const supabase = getSupabaseEnv();
  const gemini = getGeminiEnv();

  return NextResponse.json({
    status: 'ok',
    service: 'briefdesk',
    capabilities: {
      supabaseConfigured: supabase.isConfigured,
      geminiConfigured: gemini.isConfigured,
      geminiModel: gemini.isConfigured ? gemini.model : null,
      demoModeEnabled: isDemoModeEnabled(),
    },
    timestamp: new Date().toISOString(),
  });
}
