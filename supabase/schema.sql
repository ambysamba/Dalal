-- Dalal — schéma de base de données
-- À exécuter dans Supabase > SQL Editor (peut être relancé sans erreur)

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  prenom text,
  nom text,
  created_at timestamptz default now()
);

create table if not exists public.health_entries (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  date date not null default current_date,
  systolique smallint check (systolique between 50 and 260),
  diastolique smallint check (diastolique between 30 and 160),
  poids_kg numeric(5,1) check (poids_kg between 2 and 400),
  taille_cm numeric(5,1) check (taille_cm between 40 and 250),
  sommeil_h numeric(3,1) check (sommeil_h between 0 and 24),
  eau_l numeric(3,1) check (eau_l between 0 and 15),
  created_at timestamptz default now()
);

create table if not exists public.quiz_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  quiz_id text not null,
  score smallint not null,
  max_score smallint not null,
  created_at timestamptz default now()
);

-- Migration : ajoute la colonne nom si la table existait déjà
alter table public.profiles add column if not exists nom text;

create index if not exists health_entries_user_date on public.health_entries (user_id, date);
create index if not exists quiz_results_user on public.quiz_results (user_id, created_at);

-- Sécurité : chaque utilisateur ne voit et ne modifie que ses propres données
alter table public.profiles enable row level security;
alter table public.health_entries enable row level security;
alter table public.quiz_results enable row level security;

drop policy if exists "profil: lecture perso" on public.profiles;
create policy "profil: lecture perso" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profil: maj perso" on public.profiles;
create policy "profil: maj perso" on public.profiles for update using (auth.uid() = id);
drop policy if exists "profil: insert perso" on public.profiles;
create policy "profil: insert perso" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "sante: lecture perso" on public.health_entries;
create policy "sante: lecture perso" on public.health_entries for select using (auth.uid() = user_id);
drop policy if exists "sante: insert perso" on public.health_entries;
create policy "sante: insert perso" on public.health_entries for insert with check (auth.uid() = user_id);
drop policy if exists "sante: suppr perso" on public.health_entries;
create policy "sante: suppr perso" on public.health_entries for delete using (auth.uid() = user_id);

drop policy if exists "quiz: lecture perso" on public.quiz_results;
create policy "quiz: lecture perso" on public.quiz_results for select using (auth.uid() = user_id);
drop policy if exists "quiz: insert perso" on public.quiz_results;
create policy "quiz: insert perso" on public.quiz_results for insert with check (auth.uid() = user_id);

-- Crée automatiquement le profil à l'inscription
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, prenom, nom)
  values (new.id, new.raw_user_meta_data ->> 'prenom', new.raw_user_meta_data ->> 'nom');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- Historique des conversations du chat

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


-- Migration 004 : permet à un utilisateur de supprimer son propre compte (exigé par Google Play)
-- Toutes ses données (profil, suivi, quiz, conversations) sont effacées en cascade.
-- À exécuter dans Supabase > SQL Editor (peut être relancé sans erreur)

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'Non connecté';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;


-- Migration 005 : photo de profil
-- À exécuter dans Supabase > SQL Editor (peut être relancé sans erreur)

-- Chemin de la photo dans le stockage
alter table public.profiles add column if not exists avatar_path text;

-- Espace de stockage privé pour les photos (2 Mo max, images uniquement)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Chaque utilisateur ne peut lire et modifier que le dossier qui porte son identifiant
drop policy if exists "avatars: lecture perso" on storage.objects;
create policy "avatars: lecture perso" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars: ajout perso" on storage.objects;
create policy "avatars: ajout perso" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars: maj perso" on storage.objects;
create policy "avatars: maj perso" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars: suppr perso" on storage.objects;
create policy "avatars: suppr perso" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);


-- Migration 006 : traitements (médicaments, heures de prise, durée) et suivi des prises
-- À exécuter dans Supabase > SQL Editor (peut être relancé sans erreur)

create table if not exists public.medicaments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  nom text not null check (char_length(nom) between 1 and 120),
  dosage text check (char_length(dosage) <= 200),          -- ex : 1 comprimé de 500 mg
  mode_emploi text check (char_length(mode_emploi) <= 500), -- ex : après le repas, avec un grand verre d'eau
  heures text[] not null default '{}',                      -- ex : {08:00,20:00}
  date_debut date not null default current_date,
  date_fin date,
  rappels boolean not null default true,
  created_at timestamptz default now(),
  check (date_fin is null or date_fin >= date_debut)
);

create table if not exists public.prises (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  medicament_id uuid not null references public.medicaments on delete cascade,
  jour date not null,
  heure text not null,
  pris_a timestamptz default now(),
  unique (medicament_id, jour, heure)
);

create index if not exists medicaments_user on public.medicaments (user_id, date_debut);
create index if not exists prises_user_jour on public.prises (user_id, jour);

alter table public.medicaments enable row level security;
alter table public.prises enable row level security;

drop policy if exists "med: lecture perso" on public.medicaments;
create policy "med: lecture perso" on public.medicaments for select using (auth.uid() = user_id);
drop policy if exists "med: insert perso" on public.medicaments;
create policy "med: insert perso" on public.medicaments for insert with check (auth.uid() = user_id);
drop policy if exists "med: maj perso" on public.medicaments;
create policy "med: maj perso" on public.medicaments for update using (auth.uid() = user_id);
drop policy if exists "med: suppr perso" on public.medicaments;
create policy "med: suppr perso" on public.medicaments for delete using (auth.uid() = user_id);

drop policy if exists "prise: lecture perso" on public.prises;
create policy "prise: lecture perso" on public.prises for select using (auth.uid() = user_id);
drop policy if exists "prise: insert perso" on public.prises;
create policy "prise: insert perso" on public.prises for insert with check (
  auth.uid() = user_id
  and exists (select 1 from public.medicaments m where m.id = medicament_id and m.user_id = auth.uid())
);
drop policy if exists "prise: suppr perso" on public.prises;
create policy "prise: suppr perso" on public.prises for delete using (auth.uid() = user_id);
