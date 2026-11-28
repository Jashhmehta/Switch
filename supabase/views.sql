-- Views. Run after policies.sql. Views inherit RLS from their base tables when
-- created by the table owner. Verify: query each view while signed out and
-- confirm zero rows.

-- jobs joined with their application, if any
create or replace view v_jobs as
select
  j.*,
  a.id                as application_id,
  a.status            as application_status,
  a.applied_at,
  a.next_follow_up_at,
  a.resume_id,
  a.recruiter_name,
  a.recruiter_email,
  (a.id is not null)  as is_applied,
  case when j.posted_at is null then null
       else (current_date - j.posted_at) end as days_since_posted
from jobs j
left join applications a on a.job_id = j.id;

-- applied, no movement, a week gone
create or replace view v_follow_up_queue as
select v.*, (current_date - v.applied_at) as days_since_applied
from v_jobs v
where v.is_applied
  and v.application_status = 'applied'
  and v.applied_at <= current_date - interval '7 days'
  and v.is_active;

-- outcome by source: the question the sheet could never answer
create or replace view v_response_rate as
select
  j.source,
  j.source_site,
  j.role_track,
  count(*)                                              as applications,
  count(*) filter (where a.status <> 'applied')         as progressed,
  count(*) filter (where a.status in ('interview','offer')) as interviews,
  round(100.0 * count(*) filter (where a.status <> 'applied')
        / nullif(count(*),0), 1)                        as response_rate_pct
from applications a
join jobs j on j.id = a.job_id
group by j.source, j.source_site, j.role_track;

-- what keeps blocking me, ranked
create or replace view v_gap_report as
select
  k.keyword,
  k.category,
  count(*) as occurrences,
  count(*) filter (where j.role_track = 'SE') as se_count,
  count(*) filter (where j.role_track = 'BA') as ba_count
from jd_keywords k
join jobs j on j.id = k.job_id
where k.is_gap
group by k.keyword, k.category
order by occurrences desc;
