import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { mapDocumentRow, mapTaskRow } from '@/lib/db';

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

  const [{ data: docs, error: docsErr }, { data: tasks, error: tasksErr }] = await Promise.all([
    supabase
      .from('documents')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    supabase.from('tasks').select('*').eq('user_id', user.id),
  ]);

  if (docsErr) {
    return NextResponse.json({ error: docsErr.message }, { status: 500 });
  }
  if (tasksErr) {
    return NextResponse.json({ error: tasksErr.message }, { status: 500 });
  }

  return NextResponse.json({
    documents: (docs ?? []).map(mapDocumentRow),
    tasks: (tasks ?? []).map(mapTaskRow),
  });
}
