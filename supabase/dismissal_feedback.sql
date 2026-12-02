-- Migration: dismissal_feedback
-- Applied to project scmqypvpnuwsrrwghyws on 2026-12-02, with a second
-- migration harden_advisor_warnings recorded at the end of this file.
-- Recorded here so the repo shows what ran; every statement is idempotent or
-- create-or-replace, so the file can be re-run.
--
-- Why this exists: the sweeps produce bad data and nothing in the system says
-- why a job was rejected. The dismissal reason is the training signal the
-- sweep prompts are rewritten from, so it has to be queryable and
-- aggregatable, not just stored.
--
-- Nothing the scheduled sweeps write to is touched: jobs_dedupe,
-- applications_one_per_job, is_active and v_jobs are all left as they were.

-- One row per dismissal EVENT, not per job. Dismiss, undo, dismiss again with
-- a different reason leaves two rows, and that history is the point, so there
-- is deliberately no unique constraint on job_id.
create table if not exists public.job_feedback (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  job_id        uuid not null references public.jobs(id) on delete cascade,
  reason_code   text not null,
  reason_detail text,
  created_at    timestamptz not null default now(),
  -- A text column with a check constraint rather than an enum: codes will be
  -- added as we learn what is wrong with the data, and extending a check
  -- constraint is one migration, while extending an enum a view depends on is
  -- not. The same list lives in src/app/core/dismissal-reasons.ts, and those
  -- two places are the only ones a new code has to be added to.
  constraint job_feedback_reason_code_check check (reason_code in (
    'scraped_or_fake',
    'experience_too_high',
    'wrong_role_type',
    'source_not_credible',
    'platform_or_domain_gate',
    'location_or_mode',
    'pay_too_low',
    'company_reputation',
    'jd_too_vague',
    'duplicate_listing',
    'posting_expired',
    'other'
  ))
);

create index if not exists job_feedback_by_owner_created
  on public.job_feedback (owner_id, created_at desc);

create index if not exists job_feedback_by_job
  on public.job_feedback (job_id);

alter table public.job_feedback enable row level security;

-- One policy, the same shape as every other table in this schema.
drop policy if exists job_feedback_owner on public.job_feedback;
create policy job_feedback_owner on public.job_feedback
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- The analytics cross the sweep prompts get rewritten from: reason code
-- against where the job came from. security_invoker, like every other view
-- here, so the base tables' RLS still applies.
drop view if exists public.v_dismissal_quality;
create view public.v_dismissal_quality with (security_invoker = true) as
select
  f.reason_code,
  j.source,
  j.source_site,
  count(*)                       as dismissals,
  round(avg(j.confidence_score)) as avg_confidence_score
from public.job_feedback f
join public.jobs j on j.id = f.job_id
group by f.reason_code, j.source, j.source_site
order by dismissals desc;

-- Dismissing writes BOTH places in one transaction, so they cannot half
-- apply. jobs.dismissed_reason is not optional: the sweep prompts read that
-- column directly over a 45 day window, so storing the reason only in
-- job_feedback would break them silently. It gets the human-readable label
-- plus the detail, because an agent has to interpret it; the snake_case code
-- stays in job_feedback, which is what the aggregation groups on.
create or replace function public.dismiss_job(
  p_job_id        uuid,
  p_reason_code   text,
  p_reason_label  text,
  p_reason_detail text default null
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_feedback_id uuid;
  v_detail      text := nullif(btrim(p_reason_detail), '');
  v_composed    text;
begin
  insert into job_feedback (job_id, reason_code, reason_detail)
  values (p_job_id, p_reason_code, v_detail)
  returning id into v_feedback_id;

  -- Label, separator, detail. A hyphen rather than an em dash: nothing in
  -- this project writes em dashes, and the resume validator rejects them.
  v_composed := p_reason_label;
  if v_detail is not null then
    v_composed := v_composed || ' - ' || v_detail;
  end if;

  update jobs
     set dismissed_at     = now(),
         dismissed_reason = v_composed
   where id = p_job_id;

  if not found then
    raise exception 'No job with id % is visible to you', p_job_id
      using errcode = 'no_data_found';
  end if;

  return v_feedback_id;
end;
$$;

-- Undo. Clears the job and deletes the one feedback row being taken back,
-- leaving any earlier dismissal history of the same job intact. The feedback
-- id is optional, so a restore from the dismissed list, where no particular
-- row is in hand, still works.
create or replace function public.restore_job(
  p_job_id      uuid,
  p_feedback_id uuid default null
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  update jobs
     set dismissed_at     = null,
         dismissed_reason = null
   where id = p_job_id;

  if not found then
    raise exception 'No job with id % is visible to you', p_job_id
      using errcode = 'no_data_found';
  end if;

  if p_feedback_id is not null then
    delete from job_feedback where id = p_feedback_id and job_id = p_job_id;
  end if;
end;
$$;

-- ------------------------------------------------- harden_advisor_warnings
-- Two pre-existing advisor warnings, neither from the migration above. Both
-- fixes are behaviour-neutral.

-- A trigger function with a role-mutable search_path. It only calls now(),
-- which lives in pg_catalog and is always searched, so an empty path is safe.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- rls_auto_enable returns event_trigger, so Postgres rejects a direct call
-- and it could never run through /rest/v1/rpc. The grant was pointless.
--
-- PUBLIC has to be named: EXECUTE on a function is granted to PUBLIC by
-- default, so revoking from anon and authenticated alone changes nothing and
-- the advisor still reports it. Applied as revoke_rls_auto_enable_from_public.
-- The ensure_rls event trigger is unaffected: the system invokes it, and an
-- event trigger needs no EXECUTE grant.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
