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
