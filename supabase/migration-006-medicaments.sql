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
