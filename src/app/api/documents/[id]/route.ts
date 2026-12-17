import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  mapAnalysisRow,
  mapConversationRow,
  mapDocumentRow,
  mapTaskRow,
} from '@/lib/db';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { data: docRow, error: docErr } = await supabase
    .from('documents')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (docErr || !docRow) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  const [{ data: analysisRow }, { data: taskRows }, { data: convRows }] = await Promise.all([
    supabase
      .from('document_analyses')
      .select('*')
      .eq('document_id', id)
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('tasks')
      .select('*')
      .eq('document_id', id)
      .eq('user_id', user.id)
      .order('position', { ascending: true }),
    supabase
      .from('document_conversations')
      .select('*')
      .eq('document_id', id)
      .eq('user_id', user.id)
      .order('created_at', { ascending: true }),
  ]);

  return NextResponse.json({
    bundle: {
      document: mapDocumentRow(docRow),
      analysis: analysisRow ? mapAnalysisRow(analysisRow) : null,
      tasks: (taskRows ?? []).map(mapTaskRow),
      conversations: (convRows ?? []).map(mapConversationRow),
    },
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase not configured.' }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const { error } = await supabase
    .from('documents')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
