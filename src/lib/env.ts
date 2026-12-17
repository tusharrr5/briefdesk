export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
  return {
    url,
    anonKey,
    isConfigured:
      Boolean(url) &&
      Boolean(anonKey) &&
      !url.includes('your-project-id') &&
      !anonKey.includes('your-supabase-anon-key'),
  };
}

export function getGeminiEnv() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  return {
    apiKey,
    model,
    isConfigured: Boolean(apiKey) && !apiKey.includes('your-gemini-api-key'),
  };
}

export function isDemoModeEnabled(): boolean {
  const flag = process.env.NEXT_PUBLIC_DEMO_MODE_ENABLED?.trim().toLowerCase();
  return flag !== 'false';
}
