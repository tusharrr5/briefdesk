-- Briefdesk Initial PostgreSQL Schema & Row-Level Security
-- Compatible with Supabase PostgreSQL 15+

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role_label text default 'Student / Builder',
  preferred_theme text not null default 'system' check (preferred_theme in ('light', 'dark', 'system')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Documents
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  category text not null default 'General',
  source_type text not null check (source_type in ('pdf', 'txt', 'pasted')),
  file_name text,
  file_size_bytes integer not null default 0 check (file_size_bytes >= 0 and file_size_bytes <= 10485760),
  raw_text text not null check (char_length(trim(raw_text)) > 0),
  word_count integer not null default 0 check (word_count >= 0),
  status text not null default 'ready' check (status in ('processing', 'ready', 'failed')),
  error_message text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_documents_user_created
  on public.documents (user_id, created_at desc);

create index if not exists idx_documents_user_category
  on public.documents (user_id, category);

create trigger trg_documents_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

-- 3. Document Analyses
create table if not exists public.document_analyses (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null unique references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  executive_summary text not null,
  key_information jsonb not null default '[]'::jsonb,
  important_dates jsonb not null default '[]'::jsonb,
  deadlines jsonb not null default '[]'::jsonb,
  eligibility_criteria jsonb not null default '[]'::jsonb,
  deliverables jsonb not null default '[]'::jsonb,
  submission_instructions jsonb not null default '[]'::jsonb,
  relevant_links jsonb not null default '[]'::jsonb,
  ambiguous_requirements jsonb not null default '[]'::jsonb,
  verification_summary jsonb not null default '{}'::jsonb,
  model_name text not null default 'gemini-2.5-flash',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_document_analyses_user
  on public.document_analyses (user_id, created_at desc);

create trigger trg_document_analyses_updated_at
  before update on public.document_analyses
  for each row execute function public.set_updated_at();

-- 4. Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'pending' check (status in ('pending', 'completed')),
  due_date timestamptz,
  due_date_label text,
  source_quote text,
  verification_status text not null default 'needs_review' check (verification_status in ('verified', 'partial', 'unverified', 'needs_review')),
  verification_reason text,
  position integer not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_tasks_user_status_due
  on public.tasks (user_id, status, due_date asc nulls last);

create index if not exists idx_tasks_document_pos
  on public.tasks (document_id, position asc);

create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- 5. Document Conversations (Grounded Q&A)
create table if not exists public.document_conversations (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(trim(content)) > 0),
  citations jsonb not null default '[]'::jsonb,
  insufficient_context boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_doc_conversations_doc_created
  on public.document_conversations (document_id, created_at asc);

-- ==========================================
-- Row-Level Security (RLS) Policies
-- ==========================================

alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_analyses enable row level security;
alter table public.tasks enable row level security;
alter table public.document_conversations enable row level security;

-- Profiles: users can only read/update their own profile
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Documents: strict owner-only access
create policy "documents_select_own"
  on public.documents for select
  using (auth.uid() = user_id);

create policy "documents_insert_own"
  on public.documents for insert
  with check (auth.uid() = user_id);

create policy "documents_update_own"
  on public.documents for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "documents_delete_own"
  on public.documents for delete
  using (auth.uid() = user_id);

-- Document Analyses: strict owner-only access
create policy "analyses_select_own"
  on public.document_analyses for select
  using (auth.uid() = user_id);

create policy "analyses_insert_own"
  on public.document_analyses for insert
  with check (auth.uid() = user_id);

create policy "analyses_update_own"
  on public.document_analyses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "analyses_delete_own"
  on public.document_analyses for delete
  using (auth.uid() = user_id);

-- Tasks: strict owner-only access
create policy "tasks_select_own"
  on public.tasks for select
  using (auth.uid() = user_id);

create policy "tasks_insert_own"
  on public.tasks for insert
  with check (auth.uid() = user_id);

create policy "tasks_update_own"
  on public.tasks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "tasks_delete_own"
  on public.tasks for delete
  using (auth.uid() = user_id);

-- Document Conversations: strict owner-only access
create policy "conversations_select_own"
  on public.document_conversations for select
  using (auth.uid() = user_id);

create policy "conversations_insert_own"
  on public.document_conversations for insert
  with check (auth.uid() = user_id);

create policy "conversations_delete_own"
  on public.document_conversations for delete
  using (auth.uid() = user_id);

-- Grant table permissions to authenticated role (RLS enforces per-user isolation)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table
  public.profiles,
  public.documents,
  public.document_analyses,
  public.tasks,
  public.document_conversations
to authenticated;
