# SWITCH — Technical Build Specification

**Hand this file to Claude Code as the build brief.**

SWITCH is a personal job-search tracker that replaces a Google Sheet. Job postings are captured by Claude sweeps into Supabase Postgres. This Angular app is how the postings are read, filtered and acted on.

Single user. No multi-tenancy, no teams, no sharing.

---

## 0. Scope

Build **everything in Phase A**. Create the database objects and code seams for Phase B but do not implement the behaviour.

### Phase A — build now

| Area | What |
|---|---|
| Auth | Supabase magic-link sign in, route guard |
| Jobs | Filterable list of job cards, detail view, real freshness from `posted_at` |
| Applications | Mark applied, change status, record dates and recruiter details, follow-up queue |
| Profile | Edit the stored profile that later drives resume generation |
| Insights | Counts, response rate by source, gap report |
| Data | Full schema, RLS, views, generated TypeScript types |

### Phase B — scaffold only, do not implement

| Area | What to leave in place |
|---|---|
| Resume generation | `resumes` table, `ResumeService` with typed interface and `NotImplementedError`, disabled "Generate tailored resume" button with tooltip "Available in a later phase" |
| PDF download | Nothing beyond the above |
| Gmail drafting | `recruiter_email` and `mail_drafted` columns populated and displayed read-only. No compose UI |
| Deployment | No CI, no Dockerfile, no deploy config. Keep the build a standard `ng build` with all configuration read from environment files so hosting is a later, trivial step |

**Do not** add a flashy landing page, animations beyond simple transitions, a dashboard of decorative stat tiles, or any dependency not listed in section 2.

---

## 1. Non-negotiables

1. **Row Level Security is enabled on every table before any data is inserted.** The anon key ships in the browser bundle. A table without a policy is world-readable.
2. **No `any`.** Generate Supabase types and use them.
3. **Standalone components only.** No NgModules.
4. **Every async view has three states**: loading, empty, error. No silent blank screens.
5. **Dates are dates.** `posted_at` is a `date` column. Freshness is always computed at render time, never stored as text. This is the single most important data rule in the project.
6. **No em dashes in any user-facing string.** Use commas, colons or full stops.

---

## 2. Stack

| Layer | Choice | Version |
|---|---|---|
| Framework | Angular, standalone + signals | 18 or later |
| UI components | Angular Material, M3 | matching Angular |
| Styling | SCSS with CSS custom properties | — |
| Data | `@supabase/supabase-js` | 2.x |
| Types | `supabase gen types typescript` | — |
| Dates | `date-fns` | 3.x |
| Charts | `chart.js` + `ng2-charts` | latest stable |

Nothing else. No NgRx, no Tailwind, no component library beyond Material.

---

## 3. Project structure

```
src/
  app/
    core/
      supabase/            supabase.client.ts, database.types.ts (generated)
      auth/                auth.service.ts, auth.guard.ts
      models/              job.model.ts, application.model.ts, profile.model.ts,
                           resume.model.ts, insights.model.ts
      services/            jobs.service.ts, applications.service.ts,
                           profile.service.ts, insights.service.ts,
                           resume.service.ts (stub), toast.service.ts
      utils/               freshness.util.ts, score.util.ts
    features/
      auth/                login.page.ts
      jobs/                jobs-list.page.ts, job-filters.component.ts,
                           job-card.component.ts, job-detail.page.ts
      applications/        applications.page.ts, application-dialog.component.ts,
                           follow-up-queue.component.ts
      profile/             profile.page.ts
      insights/            insights.page.ts
    shared/
      ui/                  page-header, empty-state, score-badge, status-chip,
                           freshness-pill, field-row, confirm-dialog
    app.config.ts
    app.routes.ts
  styles/
    _tokens.scss
    _typography.scss
    styles.scss
  environments/
    environment.ts
    environment.development.ts
supabase/
  schema.sql
  policies.sql
  views.sql
  seed.sql
```

---

## 4. Database

Run these in order in the Supabase SQL editor. Keep them in `supabase/` in the repo.

### 4.1 Enums and tables — `schema.sql`

```sql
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
```

### 4.2 Row Level Security — `policies.sql`

```sql
alter table profile       enable row level security;
alter table jobs          enable row level security;
alter table resumes       enable row level security;
alter table applications  enable row level security;
alter table jd_keywords   enable row level security;
alter table naukri_weekly enable row level security;
alter table events        enable row level security;

do $$
declare t text;
begin
  foreach t in array array['profile','jobs','resumes','applications',
                           'jd_keywords','naukri_weekly','events']
  loop
    execute format(
      'create policy %I_owner_all on %I for all
         using (owner_id = auth.uid())
         with check (owner_id = auth.uid())', t, t);
  end loop;
end $$;
```

### 4.3 Views — `views.sql`

```sql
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
```

Views inherit RLS from their base tables when created by the table owner. Verify after creating: query each view while signed out and confirm zero rows.

---

## 5. TypeScript models

Generate `database.types.ts` with the Supabase CLI. Then hand-write the domain models the UI uses:

```ts
export type RoleTrack = 'SE' | 'BA';
export type JobSource = 'routine' | 'manual';
export type ApplicationStatus =
  | 'applied' | 'screening' | 'interview' | 'offer' | 'rejected' | 'withdrawn';

export interface ScoreBreakdown {
  requirements: number;   // out of 35
  experience: number;     // out of 25
  competition: number;    // out of 20
  blockers: number;       // out of 20
  penalties?: { reason: string; points: number }[];
}

export interface Job {
  id: string;
  source: JobSource;
  sourceSite: string | null;
  roleTrack: RoleTrack;
  company: string;
  companyType: string | null;
  roleTitle: string;
  location: string | null;
  workMode: string | null;
  experienceRequired: string | null;
  salaryRange: string | null;
  postedAt: string | null;        // ISO date
  capturedAt: string;
  applyLink: string | null;
  jdResponsibilities: string | null;
  jdRequirements: string | null;
  jdRaw: string | null;
  confidenceScore: number | null;
  scoreBreakdown: ScoreBreakdown | null;
  whyFit: string | null;
  gaps: string | null;
  legit: 'verified' | 'probably_genuine' | 'unverified' | null;
  legitNote: string | null;
  isActive: boolean;
  // from v_jobs
  isApplied: boolean;
  applicationId: string | null;
  applicationStatus: ApplicationStatus | null;
  appliedAt: string | null;
  daysSincePosted: number | null;
}
```

Map snake_case to camelCase in one place: a `mapJob(row)` function in `jobs.service.ts`. Do not scatter mapping through components.

---

## 6. UI specification

Professional and plain. The reference is a well-built internal tool, not a marketing site.

### 6.1 Tokens — `_tokens.scss`

```scss
:root {
  --bg:            #f6f7f9;
  --surface:       #ffffff;
  --surface-sunk:  #eef1f4;
  --border:        #dde3e9;
  --text:          #14181d;
  --text-muted:    #5b6673;
  --accent:        #1a3c5e;
  --accent-soft:   #e8eef4;

  --good:          #2c7049;
  --good-soft:     #e2f0e8;
  --info:          #2b5f94;
  --info-soft:     #e4edf6;
  --warn:          #8a6118;
  --warn-soft:     #fbf0db;
  --danger:        #a3302a;
  --danger-soft:   #f8e6e5;

  --radius:        8px;
  --radius-sm:     6px;

  --space-1: 4px;  --space-2: 8px;  --space-3: 12px;
  --space-4: 16px; --space-5: 24px; --space-6: 32px; --space-7: 48px;

  --shadow-card: 0 1px 2px rgba(20, 24, 29, 0.06);
}
```

Light theme only. Define every colour as a token so a dark theme is a later, contained change.

### 6.2 Typography

System font stack: `-apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.

| Role | Size | Weight | Use |
|---|---|---|---|
| Page title | 24px | 600 | One per page |
| Section | 16px | 600 | Card and panel headings |
| Body | 14px | 400 | Default |
| Secondary | 13px | 400 | Meta rows, muted text |
| Micro | 11px | 600, 0.06em tracking, uppercase | Chip and label text |

Numbers that align in columns get `font-variant-numeric: tabular-nums`.

### 6.3 Layout

- Max content width **1200px**, centred, 24px side gutter.
- Top app bar: product name "SWITCH" on the left, nav links (Jobs, Applications, Insights, Profile), account menu on the right. Height 56px, bottom border, no shadow.
- Page: `page-header` component (title, optional subtitle, optional right-aligned actions), then content.
- Cards: `--surface`, 1px `--border`, `--radius`, `--shadow-card`, 16px internal padding. No gradients.
- Grid of job cards: `repeat(auto-fill, minmax(320px, 1fr))`, 16px gap. One column below 700px.

### 6.4 Shared components

| Component | Spec |
|---|---|
| `score-badge` | Number plus `/100`. Background by band: ≥75 `--good-soft` on `--good`, 60 to 74 `--info-soft` on `--info`, below 60 `--warn-soft` on `--warn`. Tooltip shows the breakdown |
| `freshness-pill` | From `daysSincePosted`. 0 to 1 "Today" / "Yesterday", 2 to 6 "N days ago", 7 to 13 "Last week", 14+ "N weeks ago". Days 0 to 2 use `--good`, 3 to 7 neutral, over 7 `--text-muted`. Null renders "Date not stated" in muted text, never blank |
| `status-chip` | Applied neutral, Screening `--info`, Interview `--good`, Offer `--good` filled, Rejected `--danger`, Withdrawn muted |
| `empty-state` | Icon, one sentence of what would appear here, optional action button |
| `field-row` | Label left (120px, muted, 13px), value right. The detail page is built from these |
| `page-header` | Title, subtitle, actions slot |

---

## 7. Screens

### 7.1 `/login`

Email input, "Send magic link" button, confirmation message. Redirect to `/jobs` when a session exists. No sign-up flow: the single user is created in the Supabase dashboard.

### 7.2 `/jobs` — Jobs list

**Filter bar**, sticky under the app bar, one row that wraps:

| Control | Options | Default |
|---|---|---|
| Role track | All, Solution Engineer, Business Analyst | All |
| Freshness | Any, Last 24 hours, Last 3 days, Last 7 days, Last 14 days | Last 7 days |
| Min score | Any, 60+, 70+, 75+ | Any |
| Status | All, Not applied, Applied, Any active status | Not applied |
| Source | All, Routine, Manual | All |
| Search | Free text over company and role title | empty |
| Sort | Newest posted, Highest score, Recently captured | Newest posted |

Filters live in the URL as query params so a view is linkable and survives reload.

**Results**: count line ("14 jobs, 9 not applied"), then the card grid.

**Job card** shows, in this order: company name (16px/600), role title (14px), a meta row of location, work mode and experience required (13px muted), then a footer row of score badge, freshness pill, source chip and, when applied, a status chip. Whole card is a link to the detail page. Hover raises the border colour only.

Empty state when filters match nothing: "No jobs match these filters" plus a "Clear filters" button.

### 7.3 `/jobs/:id` — Job detail

Two-column on desktop (main 2fr, side 1fr), stacked below 900px.

**Main column**
- Header: role title as page title, company as subtitle, meta row.
- "Why this fits, and what is missing": `why_fit` and `gaps` as two labelled paragraphs. If both are null, hide the panel.
- Job description: `jd_responsibilities` and `jd_requirements` under their own headings, preserving line breaks. Fall back to `jd_raw` if the split fields are empty.

**Side column**
- Score panel: large score, then a four-row breakdown as labelled bars (Requirements 30/35 etc). Penalties listed below in `--warn`.
- Facts panel: `field-row` for posted date, captured date, source, source site, company type, salary range, legitimacy with its note.
- Actions:
  - "Open posting" primary button, `target="_blank" rel="noopener"`, disabled when `apply_link` is null.
  - "Mark as applied" button, opens the application dialog. When already applied, becomes a status dropdown plus "Edit application".
  - "Generate tailored resume" button, **disabled**, tooltip "Available in a later phase".

### 7.4 Application dialog

Opened from job detail. Fields: status (default Applied), applied date (default today), recruiter name, recruiter email, next follow-up date (default applied date + 7 days), notes. Save upserts into `applications` and writes an `events` row of type `application_status_changed`.

### 7.5 `/applications`

**Follow-up queue** at the top, from `v_follow_up_queue`. One line per job: company, role, "applied N days ago", and buttons "Mark followed up" (sets `last_contact_at` and pushes `next_follow_up_at` forward 7 days) and "No response" (sets status Rejected). Hidden entirely when the queue is empty.

**All applications** table below. Columns: company, role, track, status (inline editable), applied date, days since, next follow-up, source. Sortable by applied date and days since. Default sort: applied date descending.

### 7.6 `/profile`

A form over the single `profile` row. Plain inputs for the scalar fields. For `facts`, `employment`, `education`, `skills`, `certifications` and `honest_gaps`, provide simple repeatable list editors: add row, edit, remove, reorder. No rich text.

Explain in a one-line hint under the honest gaps editor: "These are the things resume generation will never claim you have."

### 7.7 `/insights`

Four small count tiles: total jobs, applied, in progress (screening or interview), response rate overall.

Then:
- **Response rate by source**, a horizontal bar chart from `v_response_rate`, with the application count labelled on each bar. A rate computed from fewer than 5 applications is shown greyed with a "low sample" note.
- **Gap report**, a table from `v_gap_report`: keyword, occurrences, SE count, BA count, top 20 rows.
- **Applications over time**, a line chart of applications per week.

Each panel renders its own empty state. The gap report will be empty until the sweeps start writing `jd_keywords`, so its empty state says so explicitly.

---

## 8. Services

```ts
// jobs.service.ts
list(filters: JobFilters): Promise<Job[]>          // queries v_jobs
getById(id: string): Promise<Job | null>
countsByStatus(): Promise<Record<string, number>>

// applications.service.ts
upsert(jobId: string, input: ApplicationInput): Promise<void>
updateStatus(id: string, status: ApplicationStatus): Promise<void>
markFollowedUp(id: string): Promise<void>
followUpQueue(): Promise<Job[]>
list(): Promise<ApplicationRow[]>

// profile.service.ts
get(): Promise<Profile>
save(profile: Profile): Promise<void>

// insights.service.ts
responseRate(): Promise<ResponseRateRow[]>
gapReport(limit: number): Promise<GapRow[]>
applicationsByWeek(): Promise<{ week: string; count: number }[]>

// resume.service.ts  — PHASE B STUB
generate(jobId: string): Promise<Resume> // throw new Error('Not implemented')
```

State lives in signals inside page components. No global store.

Every service method wraps Supabase errors and surfaces them through `ToastService`. Never swallow an error silently.

---

## 9. Conventions

- `OnPush` change detection everywhere.
- `inject()` rather than constructor injection.
- Component files under 200 lines. Split when larger.
- Dates formatted through one helper: `formatDate(iso, 'd MMM yyyy')`. Never inline `toLocaleDateString`.
- All user-facing copy in the template, not built in TypeScript.
- `aria-label` on every icon-only button. Focus states visible.
- No `console.log` in committed code.

---

## 10. Environment

```ts
// environments/environment.ts
export const environment = {
  production: false,
  supabaseUrl: '',      // filled from .env at setup time
  supabaseAnonKey: ''
};
```

Read these at build time. Do not hardcode. Document in the README that `supabaseAnonKey` is safe to ship in the bundle **only because RLS is enabled**.

---

## 11. Acceptance criteria

The build is done when all of these pass:

1. `ng build` completes with no errors and no `any` in `src/app`.
2. Signing in with a magic link lands on `/jobs`. Visiting `/jobs` signed out redirects to `/login`.
3. A job with `posted_at` three days ago shows "3 days ago", and that string changes the next day without any data change.
4. A job with `posted_at = null` shows "Date not stated", not a blank or an error.
5. Changing any filter updates the URL, and reloading that URL restores the same result set.
6. Marking a job applied creates exactly one `applications` row. Attempting it twice updates rather than duplicating.
7. An application dated 8 days ago with status `applied` appears in the follow-up queue. Changing its status to `screening` removes it.
8. `/insights` renders without errors against an empty database, showing empty states rather than zeros-as-data.
9. Querying any table with the anon key and no session returns zero rows.
10. The "Generate tailored resume" button is visible, disabled, and explains why.
11. The app is usable at 400px wide with no horizontal scroll.

---

## 12. Build order for Claude Code

1. Scaffold the Angular app, install dependencies, set up tokens and typography.
2. Supabase client, auth service, guard, login page, app shell with nav.
3. Generate database types from the live schema.
4. Models and `jobs.service.ts`, then the jobs list with filters and cards.
5. Job detail page.
6. Applications: dialog, service, list page, follow-up queue.
7. Profile page.
8. Insights page.
9. Shared UI polish pass: empty states, loading skeletons, focus styles, 400px check.
10. README covering local run, env vars and the Supabase setup steps.

Commit after each numbered step.
