-- Naukri weekly audit: tables, views and the one migration this repo applied.
--
-- The tables and the first four views were created outside this repo by the
-- audit skill. They are recorded here so the repo and the remote agree, which
-- is what `supabase db pull` would otherwise do: this project has never been
-- `supabase init`-ed or linked locally (no config.toml, no migrations/), and
-- linking needs the database password, so the repo keeps hand-written SQL in
-- this folder instead. Everything below is idempotent and matches the live
-- definitions as of 2026-12-06.
--
-- Only v_naukri_weekly_trend was changed from here, applied as the migration
-- naukri_weekly_trend_windows. It is at the end of this file.
--
-- This is the audit skill's data. The SWITCH app only reads it.

-- ---------------------------------------------------------------- tables

-- One row per audit run.
create table if not exists public.naukri_weekly (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null default auth.uid(),
  week_of             date not null,
  completeness_pct    integer,
  profile_updated_at  date,
  resume_uploaded_at  date,
  search_appearances  integer,
  appearances_period  text,
  recruiter_actions   integer,
  profile_views       integer,
  top_keywords        text[],
  on_target_hits      integer,
  off_target_hits     integer,
  recs_on_target_pct  integer,
  invites_received    integer,
  invites_on_target   integer,
  applications_sent   integer,
  applications_viewed integer,
  responses           integer,
  genuine_action_rate numeric(5, 2),
  verdict             text,
  created_at          timestamptz not null default now(),
  headline            text,
  headline_chars      integer,
  key_skills          text[],
  key_skills_count    integer,
  summary_chars       integer,
  it_skills_count     integer,
  projects_present    boolean,
  current_industry    text,
  department          text,
  role_category       text,
  job_role            text,
  preferred_locations text[],
  expected_salary     text,
  notice_period       text,
  visibility          text,
  subscription        text,
  subscription_expiry date,
  appearances_7d      integer,
  appearances_30d     integer,
  appearances_90d     integer,
  classified_as       text,
  top_fixes           text[],
  raw                 jsonb
);

-- Children. Each cascades from its run, so deleting a run leaves nothing.
create table if not exists public.naukri_keywords (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid(),
  run_id       uuid not null references public.naukri_weekly(id) on delete cascade,
  rank         integer,
  keyword      text not null,
  hits         integer,
  is_on_target boolean,
  created_at   timestamptz not null default now()
);

create table if not exists public.naukri_recommendations (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null default auth.uid(),
  run_id           uuid not null references public.naukri_weekly(id) on delete cascade,
  rank             integer,
  role_title       text,
  company          text,
  experience_range text,
  salary_range     text,
  location         text,
  posting_age      text,
  match_pct        integer,
  is_on_target     boolean,
  off_target_class text,
  created_at       timestamptz not null default now()
);

create table if not exists public.naukri_invites (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid(),
  run_id        uuid not null references public.naukri_weekly(id) on delete cascade,
  received_on   date,
  recruiter     text,
  company       text,
  role_title    text,
  location      text,
  salary_band   text,
  employer_type text,
  category      text,
  is_on_target  boolean,
  created_at    timestamptz not null default now()
);

create table if not exists public.naukri_applications (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid(),
  run_id       uuid not null references public.naukri_weekly(id) on delete cascade,
  applied_on   date,
  company      text,
  role_title   text,
  status_text  text,
  is_on_target boolean,
  created_at   timestamptz not null default now()
);

create table if not exists public.naukri_suggestions (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null default auth.uid(),
  run_id     uuid not null references public.naukri_weekly(id) on delete cascade,
  suggestion text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------- RLS
-- One policy per table, the same shape as every other table in this schema.
alter table public.naukri_weekly          enable row level security;
alter table public.naukri_keywords        enable row level security;
alter table public.naukri_recommendations enable row level security;
alter table public.naukri_invites         enable row level security;
alter table public.naukri_applications    enable row level security;
alter table public.naukri_suggestions     enable row level security;

-- ----------------------------------------------------------------- views
-- All security_invoker, so the base tables' RLS still applies.

create or replace view public.v_naukri_keyword_trend
with (security_invoker = true) as
select k.owner_id, w.week_of, k.keyword, k.hits, k.rank, k.is_on_target
from public.naukri_keywords k
join public.naukri_weekly w on w.id = k.run_id;

create or replace view public.v_naukri_keyword_totals
with (security_invoker = true) as
select k.owner_id,
       lower(k.keyword) as keyword,
       bool_or(k.is_on_target) as is_on_target,
       count(distinct k.run_id) as weeks_seen,
       sum(k.hits) as total_hits,
       max(w.week_of) as last_seen
from public.naukri_keywords k
join public.naukri_weekly w on w.id = k.run_id
group by k.owner_id, lower(k.keyword)
order by sum(k.hits) desc nulls last;

create or replace view public.v_naukri_monthly
with (security_invoker = true) as
select owner_id,
       date_trunc('month', week_of::timestamptz)::date as month,
       count(*) as runs,
       round(avg(search_appearances)) as avg_search_appearances,
       sum(recruiter_actions) as recruiter_actions,
       sum(profile_views) as profile_views,
       sum(invites_received) as invites_received,
       sum(invites_on_target) as invites_on_target,
       sum(applications_sent) as applications_sent,
       sum(applications_viewed) as applications_viewed,
       sum(responses) as responses,
       round(avg(recs_on_target_pct)) as avg_recs_on_target_pct,
       round(avg(genuine_action_rate), 2) as avg_genuine_action_rate,
       case when sum(coalesce(on_target_hits, 0) + coalesce(off_target_hits, 0)) > 0
            then round(100.0 * sum(on_target_hits)
                       / sum(coalesce(on_target_hits, 0) + coalesce(off_target_hits, 0)), 1)
       end as on_target_keyword_pct
from public.naukri_weekly w
group by owner_id, date_trunc('month', week_of::timestamptz)
order by date_trunc('month', week_of::timestamptz)::date desc;

-- bucket, not off_target_class: an on-target recommendation has no class, so
-- the view folds the two into one column the chart can stack directly.
create or replace view public.v_naukri_rec_mix
with (security_invoker = true) as
select r.owner_id,
       w.week_of,
       coalesce(r.off_target_class,
                case when r.is_on_target then 'on target' else 'unclassified' end) as bucket,
       count(*) as recs
from public.naukri_recommendations r
join public.naukri_weekly w on w.id = r.run_id
group by r.owner_id, w.week_of,
         coalesce(r.off_target_class,
                  case when r.is_on_target then 'on target' else 'unclassified' end)
order by w.week_of desc, count(*) desc;

-- ------------------------------------- migration: naukri_weekly_trend_windows
-- Adds the windowed appearance columns and a completeness delta. Every delta
-- on the page comes from here: the arithmetic lives in one place and the
-- component does none of it.
drop view if exists public.v_naukri_weekly_trend;
create view public.v_naukri_weekly_trend
with (security_invoker = true) as
select
  w.id, w.owner_id, w.week_of, w.classified_as, w.completeness_pct,
  w.search_appearances,
  w.search_appearances - lag(w.search_appearances) over wk as d_appearances,
  w.appearances_7d, w.appearances_30d, w.appearances_90d,
  w.recruiter_actions,
  w.recruiter_actions - lag(w.recruiter_actions) over wk as d_recruiter_actions,
  w.profile_views,
  w.profile_views - lag(w.profile_views) over wk as d_profile_views,
  w.on_target_hits, w.off_target_hits,
  case when coalesce(w.on_target_hits,0) + coalesce(w.off_target_hits,0) > 0
       then round(100.0 * w.on_target_hits
                  / (w.on_target_hits + w.off_target_hits), 1) end as on_target_keyword_pct,
  w.recs_on_target_pct,
  w.recs_on_target_pct - lag(w.recs_on_target_pct) over wk as d_recs_on_target_pct,
  w.invites_received, w.invites_on_target,
  w.applications_sent, w.applications_viewed, w.responses,
  w.genuine_action_rate,
  w.genuine_action_rate - lag(w.genuine_action_rate) over wk as d_genuine_action_rate,
  w.completeness_pct - lag(w.completeness_pct) over wk as d_completeness,
  w.profile_updated_at, w.resume_uploaded_at,
  w.week_of - lag(w.week_of) over wk as days_since_last_run,
  w.verdict
from public.naukri_weekly w
window wk as (partition by w.owner_id order by w.week_of);
