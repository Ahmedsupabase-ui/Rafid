alter table public.projects drop constraint if exists projects_public_summary_required;
alter table public.projects add constraint projects_public_summary_required
check (is_public=false or length(trim(coalesce(public_summary,'')))>=20);
create or replace function public.sync_public_project_listing()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if tg_op='DELETE' then delete from public.public_project_listings where project_id=old.id; return old; end if;
 if new.is_public then
  insert into public.public_project_listings(project_id,name,sector,stage,public_summary,support_needs,country,created_at,updated_at)
  values(new.id,new.name,new.sector,new.stage,new.public_summary,new.support_needs,new.country,new.created_at,now())
  on conflict(project_id) do update set name=excluded.name,sector=excluded.sector,stage=excluded.stage,
   public_summary=excluded.public_summary,support_needs=excluded.support_needs,country=excluded.country,updated_at=now();
 else delete from public.public_project_listings where project_id=new.id; end if;
 return new;
end; $$;
revoke execute on function public.sync_public_project_listing() from public,anon,authenticated;
revoke execute on function public.set_support_request_project_owner() from public,anon,authenticated;
grant usage on schema public to anon,authenticated;
grant select on public.public_project_listings to anon,authenticated;
grant select,insert,update on public.support_requests to authenticated;
grant select,insert,update,delete on public.projects to authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select on public.opportunities to anon,authenticated;
grant select,insert,delete on public.saved_opportunities to authenticated;
grant select,insert,update,delete on public.applications to authenticated;
