import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { TaskCreateSchema } from '@/lib/schemas';
import { mapTaskRow } from '@/lib/db';

export async function GET() {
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

  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('user_id', user.id)
    .order('due_date', { ascending: true, nullsFirst: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tasks: (data ?? []).map(mapTaskRow) });
}

export async function POST(request: NextRequest) {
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

  const body = await request.json().catch(() => null);
  const parsed = TaskCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid task payload.' },
      { status: 400 }
    );
  }

  const { data: docCheck } = await supabase
    .from('documents')
    .select('id')
    .eq('id', parsed.data.documentId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!docCheck) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      document_id: parsed.data.documentId,
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      priority: parsed.data.priority,
      status: 'pending',
      due_date: parsed.data.dueDate ?? null,
      due_date_label: parsed.data.dueDateLabel ?? null,
      source_quote: null,
      verification_status: 'needs_review',
      verification_reason: 'User-created task.',
    })
    .select()
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? 'Failed to create task.' }, { status: 500 });
  }

  return NextResponse.json({ task: mapTaskRow(data) }, { status: 201 });
}
