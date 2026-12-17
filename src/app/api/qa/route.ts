import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getGeminiEnv, isDemoModeEnabled } from '@/lib/env';
import { checkRateLimit } from '@/lib/rate-limit';
import { QaRequestSchema } from '@/lib/schemas';
import { AiServiceError, answerDocumentQuestionWithGemini } from '@/lib/gemini';
import { answerDemoQuestion } from '@/lib/demo-data';
import { mapConversationRow } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const userResult = supabase ? await supabase.auth.getUser() : { data: { user: null } };
    const user = userResult.data.user;
    const isDemoCookie = request.cookies.get('briefdesk_demo')?.value === '1';

    if (!user && !(isDemoCookie && isDemoModeEnabled())) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const rate = checkRateLimit(`qa:${user?.id ?? 'demo'}`, 25, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Rate limit exceeded. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = QaRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid Q&A request.' },
        { status: 400 }
      );
    }

    const geminiEnv = getGeminiEnv();

    // Demo mode (client passes rawText when doc is stored in browser localStorage)
    if (!user || !supabase) {
      const rawText = typeof body?.rawText === 'string' ? body.rawText : '';
      if (!rawText || rawText.trim().length < 10) {
        return NextResponse.json(
          { error: 'Document text is required for Demo Mode Q&A.' },
          { status: 400 }
        );
      }
      const result = geminiEnv.isConfigured
        ? await answerDocumentQuestionWithGemini(rawText, parsed.data.question)
        : answerDemoQuestion(rawText, parsed.data.question);

      return NextResponse.json({
        answer: result.answer,
        citations: result.citations,
        insufficientContext: result.insufficientContext,
      });
    }

    // Authenticated Supabase mode
    const { data: docRow, error: docErr } = await supabase
      .from('documents')
      .select('id, raw_text')
      .eq('id', parsed.data.documentId)
      .eq('user_id', user.id)
      .single();

    if (docErr || !docRow) {
      return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
    }

    const { data: historyRows } = await supabase
      .from('document_conversations')
      .select('role, content')
      .eq('document_id', docRow.id)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(4);

    const recentHistory = (historyRows ?? []).reverse().map((r) => ({
      role: r.role as 'user' | 'assistant',
      content: String(r.content),
    }));

    const result = await answerDocumentQuestionWithGemini(
      docRow.raw_text,
      parsed.data.question,
      recentHistory
    );

    const { data: insertedRows, error: insertErr } = await supabase
      .from('document_conversations')
      .insert([
        {
          document_id: docRow.id,
          user_id: user.id,
          role: 'user',
          content: parsed.data.question,
          citations: [],
          insufficient_context: false,
        },
        {
          document_id: docRow.id,
          user_id: user.id,
          role: 'assistant',
          content: result.answer,
          citations: result.citations,
          insufficient_context: result.insufficientContext,
        },
      ])
      .select();

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    return NextResponse.json({
      answer: result.answer,
      citations: result.citations,
      insufficientContext: result.insufficientContext,
      messages: (insertedRows ?? []).map(mapConversationRow),
    });
  } catch (err) {
    if (err instanceof AiServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
