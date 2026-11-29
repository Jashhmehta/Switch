# SWITCH — Phase 2 build spec

**Read this file completely before writing any code.** It replaces nothing in
`SWITCH_TECHNICAL_SPEC.md`; it adds to it. Where the two disagree, this file wins.

Work through section 10 in order. Commit after each numbered step with the
message given there. Stop and ask rather than guessing.

---

## 0. Ground rules

**Do not touch these.** They are live and working, and four scheduled and manual
job sweeps write into them twice a day:

- the `jobs` table and everything that reads it
- `applications`, `jd_keywords`, `events`
- the four views
- any existing RLS policy

**Do not create, drop or alter any database object except the ones in section 3.**

**Do not write content into `career_context`.** You will create the table and the
editor. The content is seeded separately by someone with the user's history. An
empty `career_context` is the correct state when you finish.

**Supabase project ref:** `scmqypvpnuwsrrwghyws`

**Never put the Anthropic API key, or any key, in anything under `src/`.**

**Secrets stay out of commits.** If you ever find yourself about to commit a file
containing a key, stop and say so.

---

## 1. What is being built

| # | Change | Verifiable when |
|---|---|---|
| 1 | Insights hidden from nav and router | `/insights` 404s, no nav item, files still on disk |
| 2 | Profile rebuilt: LinkedIn-style editor, computed experience | Adding a role updates the header figure live |
| 3 | Career context editor | Markdown saves and reloads |
| 4 | Dark / light / system theme | No white flash on reload in dark mode |
| 5 | Resume generation, built but gated | Renderer produces a correct PDF from a fixture |
| 6 | CI workflow | Green check on a pull request |

---

## 2. Step 1 — Hide Insights

Comment out, do not delete:

1. the Insights nav item in the shell component
2. the `/insights` route entry in `app.routes.ts`

Both commented blocks carry this exact marker so they are findable:

```ts
// TEMP 2026-11-29: Insights hidden until the screen is rebuilt.
// Component, service and queries are intact in features/insights/.
```

Leave `features/insights/` untouched. Do not delete the component, its service,
its tests or its queries. Do not remove its imports from anywhere other than the
route table.

Verify: `/insights` typed directly into the address bar must not render the
screen. If it still loads, the route was not commented out.

**Commit:** `Hide Insights nav item and route`

---

## 3. Step 2 — Database migration

Apply as one migration named `phase2_profile_tables`.

### 3.1 Before dropping anything, print what is there

Run these first and show the output in your reply. Do not proceed to the drops
until you have shown it:

```sql
select
  (select count(*) from profile) as profile_rows,
  (select jsonb_array_length(coalesce(employment, '[]'::jsonb)) from profile limit 1) as employment_entries,
  (select jsonb_array_length(coalesce(education, '[]'::jsonb)) from profile limit 1) as education_entries,
  (select jsonb_array_length(coalesce(skills, '[]'::jsonb)) from profile limit 1) as skill_entries,
  (select jsonb_array_length(coalesce(certifications, '[]'::jsonb)) from profile limit 1) as cert_entries,
  (select array_length(honest_gaps, 1) from profile limit 1) as gap_entries,
  (select years_experience from profile limit 1) as years_experience;
```

If any jsonb column holds entries, print them in full before dropping. They are
expected to be empty, but do not take that on faith.

### 3.2 New tables

```sql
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
```

**No `projects` table.** It was considered and deliberately left out.

### 3.3 Profile changes

```sql
alter table profile
  add column if not exists notice_period_days  integer,
  add column if not exists open_to_relocate    boolean not null default false,
  add column if not exists preferred_locations text[];

alter table profile
  drop column years_experience,
  drop column honest_gaps,
  drop column facts,
  drop column employment,
  drop column education,
  drop column skills,
  drop column certifications;
```

`years_experience` is dropped on purpose. Experience is computed from
`employment` rows every time it is shown, never stored. If you find yourself
wanting to cache it, do not.

### 3.4 RLS — write every policy explicitly

Policies were silently lost once before when they were created inside a `DO`
loop. **Write one `create policy` statement per table. No loops, no `DO` blocks,
no dynamic SQL.**

```sql
alter table employment     enable row level security;
alter table education      enable row level security;
alter table certifications enable row level security;
alter table skills         enable row level security;
alter table career_context enable row level security;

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
```

### 3.5 Verify, and show the output

```sql
select tablename, count(*) as policies
from pg_policies
where schemaname = 'public'
  and tablename in ('employment','education','certifications','skills','career_context')
group by tablename
order by tablename;
```

Five rows, each with at least 1. **A table with RLS enabled and zero policies
reads fine and refuses every write.** That exact state cost a full day of
debugging on this project. If any count is 0, stop and fix it before continuing.

### 3.6 Then tell the user to regenerate types

You cannot do this; it needs their linked CLI session:

```bash
supabase gen types typescript --remote > src/app/core/supabase/database.types.ts
```

Say so explicitly and wait for them to confirm before writing code against the
new tables.

**Commit:** `Add profile tables, drop jsonb columns, enable RLS`

---

## 4. Step 3 — Experience calculation

This is a pure function with tests, written before the UI that uses it.

`src/app/features/profile/experience.util.ts`

```ts
export interface ExperienceSpan {
  startDate: string;   // ISO date, always the 1st of a month
  endDate: string | null;
  isCurrent: boolean;
  countsTowardExperience: boolean;
}

export interface ExperienceTotal {
  years: number;
  months: number;
  totalMonths: number;
}

export function calculateExperience(
  spans: ExperienceSpan[],
  today: Date = new Date()
): ExperienceTotal
```

Algorithm:

1. Keep only spans where `countsTowardExperience` is true
2. Each becomes `[start, end)`; `end` is today when `isCurrent`, else `endDate`
3. Discard any span with no usable end
4. Sort by start ascending
5. Merge: if the next span starts on or before the running end, extend the
   running end to the later of the two; otherwise close the run and start a new one
6. Sum merged spans in whole months, then `years = floor(total / 12)`,
   `months = total % 12`

**Overlapping roles must be counted once.** The user taught at a university while
working full time. Summing durations reports roughly 4y 3m instead of 3y 5m,
which is an overclaim on every resume it reaches.

`today` is a parameter, not `new Date()` inline, so the tests are deterministic.

### Required tests

`experience.util.spec.ts`, all with a fixed `today`:

| Case | Expect |
|---|---|
| One current role, started 12 months ago | 1y 0m |
| Two sequential roles, no gap | sum of both |
| Two sequential roles with a 6-month gap | sum, gap excluded |
| Two fully overlapping roles | the longer one only |
| Two partly overlapping roles | the union, not the sum |
| One role with `countsTowardExperience: false` | excluded entirely |
| Empty array | 0y 0m |

All must pass before the profile screen is built.

**Commit:** `Add experience calculation with overlap merging`

---

## 5. Step 4 — Profile screen

Route `/profile`. One page, sticky header, collapsible sections. Not tabs.

### 5.1 Header

Always visible while scrolling:

```
Jash Mehta · Associate Software Engineer, Saint-Gobain INDEC
Mumbai, India · 3y 5m experience · 1 month notice
Last updated 29 Nov 2026
```

The experience figure is computed from the in-memory employment signal, so it
updates as a date is edited, before the save lands.

### 5.2 Sections, in this order

| # | Section | Shape |
|---|---|---|
| 1 | Personal details | Single form |
| 2 | Compensation and availability | Single form |
| 3 | Experience | Repeating cards, newest first, dialog editor |
| 4 | Education | Repeating cards, year dropdowns |
| 5 | Skills | Chips grouped by category |
| 6 | Certifications | Repeating cards |
| 7 | Career context | Full-width markdown editor, live preview |

**Section 1 fields:** full name, email, phone, location, LinkedIn URL, GitHub
URL, headline.

**Section 2 fields:** current CTC (text), target CTC (text), notice period
(text), notice period days (number), open to relocate (checkbox), preferred
locations (chip input).

### 5.3 Experience editor

Add and Edit both open a dialog:

- **Title** — required, text
- **Company** — required, text
- **Employment type** — select: Full-time, Part-time, Contract, Internship,
  Visiting, Freelance
- **Location** — text
- **Work mode** — select: On-site, Hybrid, Remote
- **Start** — month select + year select, both required. Store the 1st of that month
- **Currently working here** — checkbox. When ticked, End is disabled and cleared
- **End** — month + year, required unless current
- **Description** — textarea, min 5 rows, placeholder:
  *Write what you actually did, at length, in plain language. This is source
  material for resume generation, not resume prose.*
- **Counts toward total experience** — checkbox, default on, hint:
  *Turn this off for a concurrent role so months are not double-counted.*

Year dropdowns run from 1990 to the current year. No free-text date entry
anywhere.

Cards display three lines plus a duration, with a drag handle for `sort_order`:

```
Associate Software Engineer · Saint-Gobain INDEC
Full-time · Mumbai, India · Hybrid
Jan 2025 – Present · 1y 11m
```

### 5.4 Validation

- End before start — block the save, inline error on the End field
- More than one role marked current — allow, but show a warning on the section,
  since it is usually a forgotten checkbox
- Delete — confirm dialog naming the role. No undo
- Saving affects one row only, never the whole profile

### 5.5 Saving

**Explicit save per section.** A Save button, disabled until the section is
dirty, success toast on save. No autosave anywhere on this screen.

### 5.6 Career context editor

A plain textarea with a monospace font and a rendered markdown preview beside it,
stacking on narrow screens. Save button, same pattern as other sections.

Above it, this helper text verbatim:

> This is the narrative behind your profile: how your work maps onto the roles
> you are applying for, and what you must never claim. Resume generation reads
> this alongside your profile. Keep it honest.

**Do not seed or generate any content for this field.**

**Commit:** `Rebuild profile screen with LinkedIn-style editors`

---

## 6. Step 5 — Theme

Three states: System (default), Light, Dark.

- Selection sets `data-theme="light"` or `data-theme="dark"` on `<html>`, or
  removes the attribute entirely for System
- Colour tokens defined on bare `:root` with light values, redefined under
  `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { … } }`
  and again under `:root[data-theme="dark"] { … }` so an explicit choice wins
  both ways
- `color-scheme` set in both dark blocks so form controls and scrollbars follow
- Angular Material M3 light and dark themes switched by the same attribute
- Persist in `localStorage` inside `try/catch`; default to System when storage
  throws or is empty

**An inline script in `index.html`, before the Angular bundle loads, applies the
stored attribute.** Without it the page flashes white on every reload for a
dark-theme user.

Control: a three-way segmented button in the top bar. Not a sun/moon icon toggle,
which cannot express System.

Audit the confidence-score colour bands and status chips in both themes. They are
currently tuned for light only; amber on dark will be unreadable.

**Commit:** `Add system, light and dark themes`

---

## 7. Step 6 — Resume generation, parts that work without an API key

**The user does not have an Anthropic API key yet.** Build everything that can be
verified without one. Do not stub the model's output with fake content anywhere
outside a clearly named test fixture.

### 7.1 The contract

`src/app/features/resume/resume.model.ts`

```ts
export interface ResumeJson {
  contact: { name: string; email: string; phone: string;
             location: string; linkedin?: string; github?: string };
  summary: string;
  skills: { category: string; items: string[] }[];
  experience: {
    title: string;          // never altered from the profile
    company: string;
    location?: string;
    startDate: string;      // 'Jan 2025'
    endDate: string;        // 'Present'
    bullets: string[];
  }[];
  education: { institution: string; degree: string; field?: string;
               years: string }[];
  certifications: { name: string; issuer?: string; year?: string }[];
}

export interface GenerationResult {
  resume: ResumeJson;
  coverage: { matched: string[]; notMatched: { keyword: string; reason: string }[] };
  warnings: string[];
}
```

### 7.2 The PDF renderer

`src/app/features/resume/resume-pdf.ts` — turns `ResumeJson` into a PDF using
`pdfmake`. This file, not the model, owns the layout.

**Layout rules, all mandatory:**

- **No tables anywhere.** Each role is three stacked lines: title, then company
  and location, then the date range. Tables are the single biggest cause of
  autofill failure
- Single column, linear top-to-bottom reading order
- Real text only. Nothing rendered as an image
- Section headings exactly: `Experience`, `Education`, `Skills`, `Certifications`
- Dates formatted `Mon YYYY – Mon YYYY` consistently, `Present` for current
- Contact details as plain text lines at the top of the body. **Not** in a PDF
  header or footer, which many parsers discard
- One page where the content allows

### 7.3 Fixture test

Commit a hand-written `ResumeJson` fixture and a test that renders it and asserts:

- the PDF extracts to text containing the job title, company and dates in that order
- no em dash (`—`, U+2014) appears anywhere in the output
- the four section headings are present

This is how the renderer is verified without an API key.

### 7.4 The rules constant

`src/app/features/resume/generation-rules.ts`, exported as a string constant used
in the system prompt. These are not suggestions and must not be reachable from
the custom instructions box:

```
NEVER:
- Change the job title. Associate Software Engineer stays Associate Software Engineer.
- Add any skill, tool, technology or keyword not present in the profile, however
  well it would match the job description.
- Use em dashes. Use a comma, full stop or semicolon.
- Claim a Business Analyst, Solution Engineer or pre-sales job title.
- Claim RFP, RFI, bid or tender experience.
- Claim BRD or FRD authorship under those names.
- Claim any certification not listed in the profile.
- Invent a metric, percentage or figure. Use only numbers already in the
  profile or the career context.
- Change employment dates for any reason.

ALWAYS:
- Use the job description's own vocabulary where it describes something the
  candidate has actually done.
- Order bullets so the most relevant to this job comes first.
- Start each bullet with a verb; one or two lines each.
- Where the job description asks for something the candidate lacks, say nothing.
  Do not hedge, do not write around it.

PRECEDENCE, highest first:
1. Profile facts: titles, dates, employers, skills. Never overridden.
2. Career context: framing and narrative, within what the facts allow.
3. Job description: decides emphasis and ordering. Never adds experience.
4. Custom instructions: operate inside all of the above. An instruction that
   would break rule 1 or any NEVER is refused and reported as a warning.
```

### 7.5 The serverless function

`api/generate-resume.ts`

```ts
export const maxDuration = 60;
```

Behaviour:

- Reads `ANTHROPIC_API_KEY` from `process.env`
- **If the key is absent, return HTTP 501 with
  `{ error: 'not_configured', message: 'No Anthropic API key is configured.' }`.**
  Do not throw, do not return fake content
- Verifies the caller's Supabase access token from the `Authorization` header
- Reads profile, employment, education, skills, certifications, career context
  and the job row **using that token**, so RLS applies
- Calls `claude-sonnet-5-5` with the rules constant, the assembled context and
  the custom instructions, asking for `GenerationResult` as JSON
- Streams the response

### 7.6 The UI

On the job detail screen, a **Generate resume** button with a custom
instructions textarea beneath it:

> Anything specific for this one? For example: lead with the TransUnion work,
> keep it to one page, play down the teaching.

The textarea does not persist between generations.

**When the function returns 501**, disable the button and show, next to it:
*Resume generation needs an Anthropic API key. Add `ANTHROPIC_API_KEY` in Vercel
to switch this on.* Do not hide the button; the user should see the feature exists.

On success: download immediately as
`Jash_Mehta_Resume_<Company>_<Role>.pdf`, nothing written to the database, then
show the coverage panel — matched keywords, unmatched keywords with reasons, and
any warnings where custom instructions were refused.

**Commit:** `Add resume contract, PDF renderer and gated generation`

---

## 8. Step 7 — Build configuration for deployment

### 8.1 Prebuild environment script

`src/environments/environment*.ts` is gitignored, so Vercel's build has no
environment file. Create `scripts/set-env.js`:

```js
const fs = require('fs');
const { SUPABASE_URL, SUPABASE_ANON_KEY, PRODUCTION } = process.env;
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY at build time');
}
fs.mkdirSync('src/environments', { recursive: true });
const body = `export const environment = {
  production: ${PRODUCTION === 'true'},
  supabaseUrl: '${SUPABASE_URL}',
  supabaseAnonKey: '${SUPABASE_ANON_KEY}'
};
`;
fs.writeFileSync('src/environments/environment.ts', body);
fs.writeFileSync('src/environments/environment.development.ts', body);
```

Wire it as `"prebuild": "node scripts/set-env.js"` in `package.json`.

The throw is deliberate. A build that silently produces an app with empty keys is
worse than one that fails.

### 8.2 CI workflow

`.github/workflows/ci.yml` — **checks only. It must not deploy.** Vercel's Git
integration handles deployment; a second path means double builds.

```yaml
name: CI
on:
  push: { branches: [main] }
  pull_request:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npx ng lint
      - run: npx ng test --watch=false --browsers=ChromeHeadless
      - run: npx ng build
        env:
          SUPABASE_URL: https://placeholder.supabase.co
          SUPABASE_ANON_KEY: placeholder
          PRODUCTION: 'true'
```

### 8.3 Confirm the output path

Run `ng build` and report the actual output directory. Angular 17+ emits to
`dist/<project>/browser`, and Vercel's default guess is frequently wrong. The
user needs the real path for the Vercel project settings.

**Commit:** `Add build env script and CI workflow`

---

## 9. Definition of done

- [ ] `/insights` does not render; `features/insights/` intact on disk
- [ ] Five new tables exist, each with at least one RLS policy, output shown
- [ ] `profile` no longer has `years_experience`, `honest_gaps`, `facts`, or the four jsonb columns
- [ ] `calculateExperience` passes all seven tests
- [ ] Adding a role in the UI updates the header figure before saving
- [ ] Overlapping roles do not double-count
- [ ] Career context saves, reloads, and is empty
- [ ] Theme survives reload with no white flash in dark mode
- [ ] PDF fixture test passes, output contains no em dash
- [ ] Generate button visible but disabled, with the key message
- [ ] `ng build` succeeds from a clean checkout with env vars set
- [ ] Actual build output path reported

---

## 10. Order of work

1. Hide Insights
2. Migration, then stop and ask the user to regenerate types
3. Experience calculation and its tests
4. Profile screen
5. Theme
6. Resume contract, renderer, fixture test, gated function and UI
7. Build script and CI

Steps 1 and 2 are independent. 4 depends on 2 and 3. 6 depends on 4.

Before starting, give a short plan of the first three steps. Ask about anything
ambiguous rather than guessing.
