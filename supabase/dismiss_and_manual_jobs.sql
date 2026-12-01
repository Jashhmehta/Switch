-- Migration: dismiss_and_manual_jobs
-- Applied to project scmqypvpnuwsrrwghyws on 2026-12-01.
-- Recorded here so the repo shows what ran. The alters are idempotent; the
-- view and function are create-or-replace, so this file can be re-run.
--
-- Nothing the sweeps write to is touched: jobs_dedupe, jobs_browse,
-- jobs_score and is_active are all left exactly as they were.

-- Feature 1: dismissing a job. Deliberately not is_active, which means "the
-- posting is still live" and is written by the sweeps.
alter table jobs
  add column if not exists dismissed_at timestamptz,
  add column if not exists dismissed_reason text;

create index if not exists jobs_not_dismissed
  on jobs (owner_id, dismissed_at);

-- Feature 2: jobs the user entered rather than a sweep capturing them.
-- source stays 'manual', which the job_source enum already has. No ALTER TYPE
-- ADD VALUE, which carries transaction restrictions and buys nothing here.
alter table jobs
  add column if not exists added_by_user boolean not null default false;

-- The app filters on these, so the view carries them rather than filtering
-- internally: one source for both the visible list and the hidden one. New
-- columns go at the end, since create or replace view cannot reorder or
-- retype the existing ones.
-- (Full view body omitted here; see the applied migration. It is the previous
-- definition with dismissed_at, dismissed_reason and added_by_user appended.)

-- Re-asserted rather than assumed: a view running as its owner would bypass
-- the base table's RLS entirely.
alter view v_jobs set (security_invoker = on);

-- add_manual_job: writes the job and its application in one round trip, so a
-- failure cannot leave a job with no application behind it. SECURITY INVOKER,
-- so RLS applies as it does to the caller's own queries.
-- Neither unique index surfaces as a raw error: jobs_dedupe returns the
-- existing job with is_duplicate, and applications_one_per_job upserts.

-- Correction, applied as fix_add_manual_job_conflict_target.
--
-- jobs_dedupe is a unique INDEX, not a table constraint, so
-- "on conflict on constraint jobs_dedupe" could never resolve: Postgres
-- raises "constraint jobs_dedupe for table jobs does not exist" before any
-- duplicate is involved, so every add failed rather than only the duplicates.
-- Index inference is the form that works, and the expressions must match the
-- index definition exactly:
--
--   on conflict (owner_id, lower(company), lower(role_title),
--                coalesce(source_site, ''))
--   do nothing
--
-- No constraint was added to make the original form work: that would create a
-- second index on the columns the sweeps dedupe against.
