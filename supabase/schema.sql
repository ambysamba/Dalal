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
