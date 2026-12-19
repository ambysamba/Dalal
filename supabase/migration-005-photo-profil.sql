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
