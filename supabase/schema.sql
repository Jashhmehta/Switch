-- SWITCH schema. Run this first in the Supabase SQL editor, then policies.sql,
-- then views.sql. Nothing in this repo executes it for you.
create extension if not exists "pgcrypto";

create type job_source          as enum ('routine','manual');
create type role_track          as enum ('SE','BA');
create type application_status  as enum ('applied','screening','interview','offer','rejected','withdrawn');
create type legit_status        as enum ('verified','probably_genuine','unverified');

-- ---------------------------------------------------------------- profile
create table profile (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null unique default auth.uid() references auth.users(id) on delete cascade,
  full_name       text,
  email           text,
  phone           text,
  location        text,
  linkedin_url    text,
  github_url      text,
  headline        text,
  years_experience numeric(3,1),
  current_ctc     text,
  target_ctc      text,
  notice_period   text,
  -- facts: [{ id, category, text, tags: [] }]
  facts           jsonb not null default '[]'::jsonb,
  -- employment: [{ company, title, client, location, start, end, bullets: [] }]
  employment      jsonb not null default '[]'::jsonb,
  -- education: [{ degree, field, institute, start, end, grade }]
  education       jsonb not null default '[]'::jsonb,
  -- skills: { "Business Analysis": [...], "Technical": [...] }
  skills          jsonb not null default '{}'::jsonb,
  certifications  jsonb not null default '[]'::jsonb,
  honest_gaps     text[] not null default '{}',
  updated_at      timestamptz not null default now()
);

-- ------------------------------------------------------------------- jobs
create table jobs (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source              job_source not null,
  source_site         text,
  role_track          role_track not null,
  company             text not null,
  company_type        text,
  role_title          text not null,
  location            text,
  work_mode           text,
  experience_required text,
  salary_range        text,
  posted_at           date,
  captured_at         timestamptz not null default now(),
  apply_link          text,
  jd_raw              text,
  jd_responsibilities text,
  jd_requirements     text,
  confidence_score    int check (confidence_score between 0 and 100),
  score_breakdown     jsonb,
  why_fit             text,
  gaps                text,
  legit               legit_status,
  legit_note          text,
  is_active           boolean not null default true,
  last_checked_at     timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create unique index jobs_dedupe
  on jobs (owner_id, lower(company), lower(role_title), coalesce(source_site,''));
create index jobs_browse on jobs (owner_id, role_track, posted_at desc nulls last);
create index jobs_score  on jobs (owner_id, confidence_score desc nulls last);

-- ---------------------------------------------------------------- resumes
create table resumes (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  job_id             uuid references jobs(id) on delete set null,
  label              text not null,
  content            jsonb not null,
  keyword_coverage   jsonb,
  unsupported_claims jsonb,
  model              text,
  pdf_path           text,
  generated_at       timestamptz not null default now()
);

-- ----------------------------------------------------------- applications
create table applications (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  job_id            uuid not null references jobs(id) on delete cascade,
  status            application_status not null default 'applied',
  applied_at        date not null default current_date,
  resume_id         uuid references resumes(id) on delete set null,
  recruiter_name    text,
  recruiter_email   text,
  mail_drafted      boolean not null default false,
  last_contact_at   date,
  next_follow_up_at date,
  outcome           text,
  notes             text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create unique index applications_one_per_job on applications (job_id);
create index applications_followup on applications (owner_id, next_follow_up_at);

-- ----------------------------------------------------------- jd_keywords
create table jd_keywords (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  job_id      uuid not null references jobs(id) on delete cascade,
  keyword     text not null,
  category    text,
  is_required boolean not null default true,
  is_gap      boolean not null default false,
  created_at  timestamptz not null default now()
);

create index jd_keywords_gap on jd_keywords (owner_id, is_gap, keyword);

-- -------------------------------------------------------- naukri_weekly
create table naukri_weekly (
  id                   uuid primary key default gen_random_uuid(),
  owner_id             uuid not null default auth.uid() references auth.users(id) on delete cascade,
  week_of              date not null,
  completeness_pct     int,
  profile_updated_at   date,
  resume_uploaded_at   date,
  search_appearances   int,
  appearances_period   text,
  recruiter_actions    int,
  profile_views        int,
  top_keywords         text[],
  on_target_hits       int,
  off_target_hits      int,
  recs_on_target_pct   int,
  invites_received     int,
  invites_on_target    int,
  applications_sent    int,
  applications_viewed  int,
  responses            int,
  genuine_action_rate  numeric(5,2),
  verdict              text,
  created_at           timestamptz not null default now()
);

create unique index naukri_weekly_week on naukri_weekly (owner_id, week_of);

-- ------------------------------------------------------------------ events
create table events (
  id       bigserial primary key,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  job_id   uuid references jobs(id) on delete cascade,
  type     text not null,
  payload  jsonb,
  at       timestamptz not null default now()
);

create index events_recent on events (owner_id, at desc);

-- ------------------------------------------------------- updated_at trigger
create or replace function touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger jobs_touch         before update on jobs
  for each row execute function touch_updated_at();
create trigger applications_touch before update on applications
  for each row execute function touch_updated_at();
create trigger profile_touch      before update on profile
  for each row execute function touch_updated_at();
