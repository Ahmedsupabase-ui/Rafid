alter table public.profiles add column if not exists user_type text not null default 'founder',
add column if not exists organization_name text;
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id,full_name,country,user_type,organization_name)
  values (new.id,nullif(trim(new.raw_user_meta_data->>'full_name'),''),'Mauritania',
    case when new.raw_user_meta_data->>'user_type'='supporter' then 'supporter' else 'founder' end,
    nullif(trim(new.raw_user_meta_data->>'organization_name'),''))
  on conflict (id) do update set full_name=coalesce(public.profiles.full_name,excluded.full_name),
    user_type=excluded.user_type,organization_name=coalesce(public.profiles.organization_name,excluded.organization_name);
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();
revoke execute on function public.handle_new_user() from public,anon,authenticated;
