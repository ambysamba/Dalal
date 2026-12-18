-- Migration 002 : ajoute le nom de famille au profil
alter table public.profiles add column if not exists nom text;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, prenom, nom)
  values (new.id, new.raw_user_meta_data ->> 'prenom', new.raw_user_meta_data ->> 'nom');
  return new;
end;
$$;
