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
