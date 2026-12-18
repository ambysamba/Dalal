-- Migration 003 : historique des conversations du chat
-- À exécuter dans Supabase > SQL Editor (peut être relancé sans erreur)

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  titre text not null default 'Conversation',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 8000),
  created_at timestamptz default now()
);

create index if not exists conversations_user on public.conversations (user_id, updated_at desc);
create index if not exists messages_conv on public.messages (conversation_id, id);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

drop policy if exists "conv: lecture perso" on public.conversations;
create policy "conv: lecture perso" on public.conversations for select using (auth.uid() = user_id);
drop policy if exists "conv: insert perso" on public.conversations;
create policy "conv: insert perso" on public.conversations for insert with check (auth.uid() = user_id);
drop policy if exists "conv: maj perso" on public.conversations;
create policy "conv: maj perso" on public.conversations for update using (auth.uid() = user_id);
drop policy if exists "conv: suppr perso" on public.conversations;
create policy "conv: suppr perso" on public.conversations for delete using (auth.uid() = user_id);

drop policy if exists "msg: lecture perso" on public.messages;
create policy "msg: lecture perso" on public.messages for select using (auth.uid() = user_id);
drop policy if exists "msg: insert perso" on public.messages;
create policy "msg: insert perso" on public.messages for insert with check (
  auth.uid() = user_id
  and exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid())
);
