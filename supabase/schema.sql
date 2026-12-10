-- =========================================================
-- Supabase project: engineer-logbook
-- Web App: รายงานผลงานวิศวกรรมดีเด่น + บัญชีแสดงปริมาณและคุณภาพผลงาน (สาขาวิศวกรรมไฟฟ้า)
-- =========================================================

-- 1) profiles: ข้อมูลผู้ขอรับใบอนุญาต (1 แถวต่อผู้ใช้)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  license_number text not null default '',
  target_level text not null default 'สามัญวิศวกรไฟฟ้า'
    check (target_level in ('สามัญวิศวกรไฟฟ้า','วุฒิวิศวกรไฟฟ้า','ภาคีวิศวกรพิเศษไฟฟ้า')),
  sub_branch text not null default 'ไฟฟ้ากำลัง',
  updated_at timestamptz not null default now()
);

-- 2) work_logbook: บัญชีแสดงปริมาณและคุณภาพผลงาน (≥ 10 งาน)
create table if not exists public.work_logbook (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sequence_no int not null default 1,
  project_name text not null default '',
  location text not null default '',
  project_owner text not null default '',
  start_date date,
  end_date date,
  work_scopes text[] not null default '{}',
  technical_specs text not null default '',
  role_position text not null default '',
  certifier_name text not null default '',
  certifier_license text not null default '',
  cert_date date,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists work_logbook_user_idx on public.work_logbook(user_id, sequence_no);

-- 3) outstanding_reports: รายงานผลงานวิศวกรรมดีเด่น 12 หัวข้อ (1 แถวต่อผู้ใช้)
create table if not exists public.outstanding_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users(id) on delete cascade,
  featured_logbook_id uuid references public.work_logbook(id) on delete set null,
  project_title text not null default '',
  project_location text not null default '',
  featured_sequence text not null default '',
  ch1_preface text not null default '',
  ch2_acknowledgement text not null default '',
  ch3_toc text not null default '',
  ch4_introduction text not null default '',
  ch5_scope text not null default '',
  ch6_objectives text not null default '',
  ch7_investigation text not null default '',
  ch8_principles text not null default '',
  ch9_results text not null default '',
  ch10_evaluation text not null default '',
  ch11_conclusion text not null default '',
  ch12_references text not null default 'มาตรฐานการติดตั้งทางไฟฟ้าสำหรับประเทศไทย พ.ศ. 2564',
  sections jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Row Level Security: auth.uid() = user_id
alter table public.profiles enable row level security;
alter table public.work_logbook enable row level security;
alter table public.outstanding_reports enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles_delete_own" on public.profiles for delete to authenticated using ((select auth.uid()) = id);

create policy "logbook_select_own" on public.work_logbook for select to authenticated using ((select auth.uid()) = user_id);
create policy "logbook_insert_own" on public.work_logbook for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "logbook_update_own" on public.work_logbook for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "logbook_delete_own" on public.work_logbook for delete to authenticated using ((select auth.uid()) = user_id);

create policy "reports_select_own" on public.outstanding_reports for select to authenticated using ((select auth.uid()) = user_id);
create policy "reports_insert_own" on public.outstanding_reports for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "reports_update_own" on public.outstanding_reports for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "reports_delete_own" on public.outstanding_reports for delete to authenticated using ((select auth.uid()) = user_id);

create index if not exists outstanding_reports_featured_idx on public.outstanding_reports(featured_logbook_id);

-- 2026-12-10: sub-section text (existing databases)
alter table public.outstanding_reports add column if not exists sections jsonb not null default '{}'::jsonb;
