create index if not exists projects_owner_id_idx on public.projects(owner_id);
create index if not exists applications_user_id_idx on public.applications(user_id);
create index if not exists applications_project_id_idx on public.applications(project_id);
create index if not exists applications_opportunity_id_idx on public.applications(opportunity_id);
create index if not exists saved_opportunities_opportunity_id_idx on public.saved_opportunities(opportunity_id);
create index if not exists opportunities_support_type_idx on public.opportunities(support_type);
create index if not exists opportunities_published_idx on public.opportunities(is_published, verified_at desc);
