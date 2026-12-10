alter table public.projects
  add column if not exists is_public boolean not null default false,
  add column if not exists public_summary text,
  add column if not exists attachment_path text;

create table if not exists public.public_project_listings (
  project_id uuid primary key,
  name text not null, sector text, stage text not null, public_summary text,
  support_needs text[] not null default '{}', country text not null default 'موريتانيا',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.public_project_listings enable row level security;
create policy public_project_listings_read on public.public_project_listings
  for select to anon, authenticated using (true);

create or replace function public.sync_public_project_listing()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    delete from public.public_project_listings where project_id = old.id;
    return old;
  end if;
  if new.is_public then
    insert into public.public_project_listings
      (project_id,name,sector,stage,public_summary,support_needs,country,created_at,updated_at)
    values (new.id,new.name,new.sector,new.stage,new.public_summary,new.support_needs,new.country,new.created_at,now())
    on conflict (project_id) do update set name=excluded.name,sector=excluded.sector,
      stage=excluded.stage,public_summary=excluded.public_summary,support_needs=excluded.support_needs,
      country=excluded.country,updated_at=now();
  else
    delete from public.public_project_listings where project_id=new.id;
  end if;
  return new;
end;
$$;
create trigger sync_public_project_listing_trigger after insert or update or delete on public.projects
for each row execute function public.sync_public_project_listing();

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  project_owner_id uuid not null references auth.users(id) on delete cascade,
  requester_id uuid not null references auth.users(id) on delete cascade,
  requester_name text not null, requester_org text, requester_email text not null,
  message text not null, status text not null default 'new' check (status in ('new','reviewing','replied','closed')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.support_requests enable row level security;
create policy support_requests_participant_read on public.support_requests for select to authenticated
using (requester_id=(select auth.uid()) or project_owner_id=(select auth.uid()));
create policy support_requests_requester_insert on public.support_requests for insert to authenticated
with check (requester_id=(select auth.uid()) and project_owner_id<>(select auth.uid())
and exists(select 1 from public.public_project_listings l where l.project_id=support_requests.project_id));
create policy support_requests_owner_update on public.support_requests for update to authenticated
using (project_owner_id=(select auth.uid())) with check(project_owner_id=(select auth.uid()));

create or replace function public.set_support_request_project_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select p.owner_id into new.project_owner_id from public.projects p
  where p.id=new.project_id and p.is_public=true;
  if new.project_owner_id is null then raise exception 'This project is not accepting support requests'; end if;
  if new.project_owner_id=new.requester_id then raise exception 'You cannot send a support request to your own project'; end if;
  return new;
end;
$$;
create trigger set_support_request_project_owner_trigger before insert on public.support_requests
for each row execute function public.set_support_request_project_owner();

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('project-files','project-files',false,10485760,array['application/pdf','image/png','image/jpeg','image/webp'])
on conflict (id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;
create policy project_files_owner_read on storage.objects for select to authenticated
using (bucket_id='project-files' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy project_files_owner_insert on storage.objects for insert to authenticated
with check (bucket_id='project-files' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy project_files_owner_update on storage.objects for update to authenticated
using (bucket_id='project-files' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='project-files' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy project_files_owner_delete on storage.objects for delete to authenticated
using (bucket_id='project-files' and (storage.foldername(name))[1]=(select auth.uid())::text);

alter publication supabase_realtime add table public.public_project_listings;
alter publication supabase_realtime add table public.support_requests;
