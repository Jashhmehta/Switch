-- Migration: phase2_profile_tables
-- Applied to project scmqypvpnuwsrrwghyws on 2026-11-29.
-- Recorded here so the repo shows what ran. Do not re-run; it is not idempotent
-- (the drops and the create tables will both fail the second time).
--
-- Before the drops, profile held: employment [], education [], skills {},
-- certifications [], facts [], years_experience '3.5', and twelve honest_gaps
-- entries, which are archived verbatim in docs/honest_gaps_archived.md.

create table employment (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company         text not null,
  title           text not null,
  employment_type text,
  location        text,
  work_mode       text,
  start_date      date not null,
  end_date        date,
  is_current      boolean not null default false,
  description     text,
  counts_toward_experience boolean not null default true,
  sort_order      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint employment_dates_sane check (end_date is null or end_date >= start_date),
  constraint employment_current_has_no_end check (not (is_current and end_date is not null))
);

create table education (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  institution text not null,
  degree      text,
  field       text,
  start_year  integer,
  end_year    integer,
  grade       text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create table certifications (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name           text not null,
  issuer         text,
  issued_on      date,
  expires_on     date,
  credential_id  text,
  credential_url text,
  sort_order     integer not null default 0,
  created_at     timestamptz not null default now()
);

create table skills (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null,
  category    text,
  proficiency text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create unique index skills_owner_name_uniq on skills (owner_id, lower(name));

create table career_context (
  owner_id   uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  content    text not null default '',
  updated_at timestamptz not null default now()
);

alter table profile
  add column if not exists notice_period_days  integer,
  add column if not exists open_to_relocate    boolean not null default false,
  add column if not exists preferred_locations text[];

-- years_experience is dropped on purpose. Experience is computed from
-- employment rows every time it is shown, never stored.
alter table profile
  drop column years_experience,
  drop column honest_gaps,
  drop column facts,
  drop column employment,
  drop column education,
  drop column skills,
  drop column certifications;

alter table employment     enable row level security;
alter table education      enable row level security;
alter table certifications enable row level security;
alter table skills         enable row level security;
alter table career_context enable row level security;

-- One create policy per table. No loops, no DO blocks: policies were silently
-- lost once before when they were created dynamically.
create policy employment_owner on employment
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy education_owner on education
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy certifications_owner on certifications
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy skills_owner on skills
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy career_context_owner on career_context
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
