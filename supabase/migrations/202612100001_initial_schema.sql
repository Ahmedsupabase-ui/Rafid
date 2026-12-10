-- RAFID core schema. Aligned with the deployed Supabase project.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  country text not null default 'Mauritania',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  problem text,
  sector text,
  stage text not null default 'فكرة أولية',
  country text not null default 'موريتانيا',
  contact text,
  support_needs text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.opportunities (
  id text primary key,
  title text not null,
  organization text not null,
  support_type text not null check (support_type in ('funding','incubation','tech','training')),
  category text,
  description text not null,
  eligibility text[] not null default '{}',
  support_summary text,
  status_label text,
  status_tone text not null default 'blue' check (status_tone in ('green','amber','blue')),
  location text,
  official_url text not null,
  source_label text,
  verified_at date,
  application_deadline date,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_opportunities (
  user_id uuid not null references auth.users(id) on delete cascade,
  opportunity_id text not null references public.opportunities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  opportunity_id text not null references public.opportunities(id) on delete cascade,
  status text not null default 'interested' check (status in ('interested','preparing','submitted','accepted','rejected','closed')),
  notes text,
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, project_id, opportunity_id)
);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.opportunities enable row level security;
alter table public.saved_opportunities enable row level security;
alter table public.applications enable row level security;

create policy profiles_select_own on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy profiles_insert_own on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy projects_select_own on public.projects for select to authenticated using ((select auth.uid()) = owner_id);
create policy projects_insert_own on public.projects for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy projects_update_own on public.projects for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy projects_delete_own on public.projects for delete to authenticated using ((select auth.uid()) = owner_id);

create policy opportunities_read_published on public.opportunities for select to anon, authenticated using (is_published = true);

create policy saved_select_own on public.saved_opportunities for select to authenticated using ((select auth.uid()) = user_id);
create policy saved_insert_own on public.saved_opportunities for insert to authenticated with check ((select auth.uid()) = user_id);
create policy saved_delete_own on public.saved_opportunities for delete to authenticated using ((select auth.uid()) = user_id);

create policy applications_select_own on public.applications for select to authenticated using ((select auth.uid()) = user_id);
create policy applications_insert_own on public.applications for insert to authenticated with check (
  (select auth.uid()) = user_id
  and exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid()))
);
create policy applications_update_own on public.applications for update to authenticated using ((select auth.uid()) = user_id) with check (
  (select auth.uid()) = user_id
  and exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid()))
);
create policy applications_delete_own on public.applications for delete to authenticated using ((select auth.uid()) = user_id);

-- Initial opportunity directory; eligibility is always governed by the official provider.
insert into public.opportunities
(id,title,organization,support_type,category,description,eligibility,support_summary,status_label,status_tone,location,official_url,source_label,verified_at,is_published)
values
('techghil-pme-2026','برنامج دعم وتطوير المؤسسات الصغيرة والمتوسطة','TECHGHIL · موريتانيا','funding','تمويل ونمو','مواكبة فنية وتمويل بصيغة المرابحة للمؤسسات التي تريد تمويل مشروع توسع أو تطوير نشاطها.',array['مؤسسات صغيرة أو متوسطة مسجلة','مشروع نمو أو توسعة واضح','المرحلة التجريبية تغطي نواكشوط'],'تمويل مرابحة + مرافقة تقنية','ملفات طوال السنة بحسب شروط البرنامج','green','نواكشوط','https://techghil.mr/fr/entreprendre/financement-pme/','TECHGHIL الرسمي','2026-12-10',true),
('techghil-guichet','الشباك الموحد لريادة الأعمال','TECHGHIL · موريتانيا','incubation','توجيه ومرافقة','نقطة دخول واحدة لعرض فكرتك والحصول على التوجيه نحو التمويل والتدريب ومتابعة انطلاق نشاطك.',array['أصحاب الأفكار والمشاريع','المؤسسات الصغيرة والمتوسطة','قبل إنشاء النشاط أو بعده'],'تشخيص · تدريب · توجيه للتمويل · متابعة','خدمة مؤسسية متاحة عبر الوكالات','green','نواكشوط والوكالات الجهوية','https://techghil.mr/fr/services/guichet-entrepreneuriat/','TECHGHIL الرسمي','2026-12-10',true),
('aws-activate','AWS Activate','Amazon Web Services','tech','أرصدة سحابية','أرصدة ترويجية وخدمات سحابية للشركات الناشئة وفق شروط البرنامج.',array['تأسيس الشركة خلال آخر 10 سنوات','مرحلة ما قبل Series B','مسار Founders أو Portfolio'],'حتى 5,000 دولار لمسار Founders وقد يصل إلى 200,000 دولار لمسار Portfolio','التقديم عبر بوابة AWS','blue','عالمي · بحسب أهلية البلد والحساب','https://aws.amazon.com/startups/credits/','AWS الرسمي','2026-12-10',true),
('google-cloud-startups','Google for Startups Cloud Program','Google Cloud','tech','أرصدة سحابية وذكاء اصطناعي','برنامج للشركات الرقمية الناشئة يجمع أرصدة Google Cloud مع موارد تقنية وتدريب.',array['المعايير تختلف حسب الفئة والمرحلة','قد تتطلب بعض الفئات تمويلاً من Pre-Seed إلى Series A','منتج رقمي وخطة تقنية واضحة'],'قد تصل الأرصدة إلى 350,000 دولار لفئات مؤهلة وليست مضمونة','التقديم وفق الفئة والأهلية','blue','عالمي · قيود إقليمية وشروط أهلية','https://cloud.google.com/startup','Google Cloud الرسمي','2026-12-10',true),
('vercel-startups','Vercel for Startups','Vercel','tech','استضافة ونشر','برنامج ائتمانات للشركات الناشئة المؤهلة لاستخدام منصة Vercel.',array['الارتباط بشريك معتمد لدى Vercel','Series A أو أقل','موقع وبريد أعمال وإثبات الشراكة'],'قد يصل إلى 30,000 دولار وفق الشريك والاتفاق','يتطلب شريكاً معتمداً','amber','عالمي · حسب الشركاء المعتمدين','https://vercel.com/startups/credits','Vercel الرسمي','2026-12-10',true),
('openai-startups','OpenAI for Startups','OpenAI','tech','أرصدة API ودعم تقني','موارد للمؤسسين وفعاليات تقنية؛ أرصدة API متاحة عادةً عبر شركاء مؤهلين.',array['قد تتطلب أرصدة API إحالة من VC شريك','رمز إحالة ووصف للمنتج وبيانات الشركة','تحقق من الشروط الحالية'],'أرصدة محتملة ودعم تقني؛ لا يوجد مبلغ عام مضمون','الأرصدة عبر شركاء مؤهلين','amber','عالمي · بحسب شبكة الشركاء','https://openai.com/business/why-openai/startups/','OpenAI الرسمي','2026-12-10',true)
on conflict (id) do nothing;
