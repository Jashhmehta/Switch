# SWITCH — Setup Guide

**This file is for you, not for Claude Code.** It covers everything that needs a human: accounts, keys, database configuration, and the order to do things in.

Work through it top to bottom. Expect **90 minutes** for Parts 1 to 3, then however long Claude Code takes to build.

---

## Part 0 — Before you start

Check you have these. Install what is missing.

| Thing | Check with | If missing |
|---|---|---|
| Node 20 or later | `node -v` | nodejs.org, LTS build |
| npm 10+ | `npm -v` | ships with Node |
| Angular CLI | `ng version` | `npm install -g @angular/cli` |
| Git | `git --version` | git-scm.com |
| Supabase CLI | `supabase --version` | `npm install -g supabase` |
| Claude Code | already have it | — |

Create an empty folder and a git repo:

```bash
mkdir switch && cd switch && git init
```

Put both markdown files in it:

```bash
mkdir docs
# copy SWITCH_TECHNICAL_SPEC.md and SWITCH_SETUP_GUIDE.md into docs/
git add . && git commit -m "Add build spec and setup guide"
```

---

## Part 1 — Supabase (about 30 minutes)

Nothing can be built until the database exists.

### 1.1 Create the project

1. Go to **supabase.com** and sign in with GitHub.
2. **New project**.
3. Name: `switch`.
4. Database password: generate a strong one and **save it in your password manager now**. You cannot see it again and you will need it for the CLI.
5. Region: **South Asia (Mumbai)** if offered, otherwise **Southeast Asia (Singapore)**. Pick for latency from Mumbai.
6. Plan: Free.
7. Wait for provisioning, roughly two minutes.

### 1.2 Copy your keys

**Project Settings → API**. Copy and keep these two:

| Name | Looks like | Goes where |
|---|---|---|
| Project URL | `https://abcdefgh.supabase.co` | Angular environment file |
| `anon` `public` key | long JWT starting `eyJ...` | Angular environment file |

Also note your **Project reference ID** (the `abcdefgh` part). The CLI needs it.

> The `service_role` key is on the same page. **Never put it in the Angular app.** It bypasses every security policy. You will not need it at all in Phase A.

### 1.3 Create the schema

**SQL Editor → New query**. Run these in order, one at a time, checking each succeeds before the next. The SQL is in section 4 of the technical spec.

1. Paste the contents of **4.1 Enums and tables**. Run.
2. Paste **4.2 Row Level Security**. Run.
3. Paste **4.3 Views**. Run.

Then verify in **Table Editor** that you see seven tables: `profile`, `jobs`, `resumes`, `applications`, `jd_keywords`, `naukri_weekly`, `events`.

### 1.4 Confirm RLS is actually on

This is the step people skip and regret.

In **Table Editor**, each table should show a green **RLS enabled** label. If any table shows "RLS disabled" in red, stop and re-run `policies.sql`.

Then a real check. **SQL Editor**, run:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public';
```

Every row must show `rowsecurity = true`.

### 1.5 Turn on email auth and create your user

1. **Authentication → Providers → Email**. Make sure it is enabled.
2. Turn **Confirm email** on.
3. **Authentication → Users → Add user → Create new user**.
4. Use your real email. Set a password (you will sign in with magic links, but a user needs creating).
5. Copy the user's **UID**. You need it in the next step.

### 1.6 Seed your profile row

**SQL Editor**. Replace `YOUR_USER_UID` with the UID you just copied, then run:

```sql
insert into profile (owner_id, full_name, email, phone, location,
                     linkedin_url, years_experience, current_ctc, target_ctc,
                     notice_period, honest_gaps)
values (
  'YOUR_USER_UID',
  'Jash Mehta',
  'jashmehtaa@gmail.com',
  '+91 7977285717',
  'Mumbai, India',
  'https://linkedin.com/in/jashhmehta',
  3.5,
  '6.78 LPA',
  '15-20 LPA',
  '1 month',
  array[
    'No prior pre-sales or solution engineer job title',
    'No RFP, RFI or bid management experience',
    'No Business Analyst job title',
    'No formal Agile or Scrum methodology experience',
    'No BRD or FRD authorship under those names',
    'No Salesforce, ServiceNow or SAP platform certification',
    'No AWS certification',
    'No Docker or Kubernetes',
    'No Figma or wireframing tools',
    'No Power BI or Tableau depth',
    'No MBA',
    'No BFSI, insurance or healthcare domain specialisation'
  ]
);
```

You will fill in `facts`, `employment`, `education` and `skills` through the Profile screen once the app runs. Leave them empty for now.

### 1.7 Link the CLI (for type generation)

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

It will ask for the database password from step 1.1.

---

## Part 2 — Hand the spec to Claude Code (about 10 minutes of your time)

From inside the `switch` folder, start Claude Code and give it this:

```
Read docs/SWITCH_TECHNICAL_SPEC.md and build the application it describes.

Build Phase A completely. For Phase B, create only the database objects and
code seams listed, no behaviour.

Supabase project is already created with the schema, RLS and views applied,
and my user and profile row exist. Do not create or modify database objects.

Work through section 12 in order and commit after each numbered step.
Stop and ask me if anything in the spec is ambiguous rather than guessing.

Before writing code, give me a short plan of the first three steps.
```

**While it works**, two things only you can do:

### 2.1 Generate the database types

Once Claude Code has scaffolded the app (after its step 1), run:

```bash
supabase gen types typescript --linked > src/app/core/supabase/database.types.ts
```

Re-run this any time the schema changes. Tell Claude Code when you have done it.

### 2.2 Fill in the environment files

Create `src/environments/environment.development.ts`:

```ts
export const environment = {
  production: false,
  supabaseUrl: 'https://YOUR_PROJECT.supabase.co',
  supabaseAnonKey: 'YOUR_ANON_KEY'
};
```

And the same shape in `environment.ts` with `production: true`.

Add to `.gitignore`:

```
src/environments/environment*.ts
!src/environments/environment.template.ts
```

Then ask Claude Code to create `environment.template.ts` with empty strings, committed, so the repo documents what is needed without leaking your keys.

> Your anon key will be visible in the built bundle. That is normal and safe **because RLS is on**. It is not safe if you skipped step 1.4.

---

## Part 3 — Run it

```bash
npm install
ng serve
```

Open `http://localhost:4200`.

**Expected first run:**

1. You are redirected to `/login`.
2. Enter your email, click send.
3. Check your inbox, click the magic link.
4. You land on `/jobs`, which is empty, showing an empty state.

If the magic link redirects somewhere wrong, go to **Authentication → URL Configuration** in Supabase and set **Site URL** to `http://localhost:4200`.

### 3.1 Put some data in

Two options. Do the manual one first so you can see the app work.

**Option A, one row by hand.** SQL Editor:

```sql
insert into jobs (owner_id, source, source_site, role_track, company,
                  company_type, role_title, location, work_mode,
                  experience_required, posted_at, apply_link,
                  jd_requirements, confidence_score, score_breakdown,
                  why_fit, gaps, legit)
values (
  'YOUR_USER_UID', 'routine', 'nextraise', 'BA', 'GoPhygital.work',
  'Startup', 'Business Analyst', 'Mumbai, India', 'Not disclosed',
  '3+ years', '2026-11-24',
  'https://nextraise.ai/jobs/business-analyst-at-gophygital-work-1cee08a3f8ac',
  'Requirement discovery sessions with clients, scope discipline, formal change requests, acceptance criteria, UAT through client sign-off.',
  87,
  '{"requirements":27,"experience":25,"competition":20,"blockers":20,"penalties":[{"reason":"BRD and FRD mandatory","points":5}]}'::jsonb,
  'Discovery, scope control, acceptance criteria and UAT all map to HGTC. Mumbai.',
  'Never produced documents titled BRD, FRD or PRD. Small company, confirm pay early.',
  'verified'
);
```

Reload `/jobs`. You should see one card with an 87 badge.

**Option B, import the sheet.** Export each tab from the Google Sheet as CSV, then either use Supabase's Table Editor CSV import or ask Claude Code to write a one-off import script. The tricky part is `posted_at`: your sheet stores text like "Posted 24 Nov 2026", so it needs parsing into a real date. Ask Claude Code to handle that mapping explicitly.

---

## Part 4 — Point one sweep at the database

Do this **only after the app works** and you have browsed real rows in it.

1. In **claude.ai → Settings → Connectors**, add the **Supabase** connector and authorise it for the `switch` project.
2. In a normal Claude conversation, ask it to verify: "Insert a test row into my `jobs` table through the Supabase connector, then read it back and delete it." Confirm it works before changing anything else.
3. Edit **one** scheduled task, the BA one. Replace the Google Sheets section of its prompt with an instruction to insert into `jobs` via the Supabase connector, mapping each sheet column to its database column. Leave the search strategy, scoring model and rejection rules untouched.
4. Let it fire once. Check the row in the app.
5. Only when that works, change the SE routine and both manual prompts.

**Keep the Google Sheet running until all four sweeps have written clean rows for a full week.** It costs nothing to leave it and it is your fallback.

---

## Human-intervention checklist

Everything on this list needs you. Nothing on it can be done by Claude Code.

### Accounts and keys
- [ ] Supabase account created
- [ ] Project `switch` created, region chosen
- [ ] Database password saved in a password manager
- [ ] Project URL copied
- [ ] `anon` key copied
- [ ] Project reference ID noted
- [ ] `service_role` key **not** copied anywhere near the app

### Database
- [ ] `schema.sql` run successfully
- [ ] `policies.sql` run successfully
- [ ] `views.sql` run successfully
- [ ] Seven tables visible in Table Editor
- [ ] `pg_tables` query confirms `rowsecurity = true` on all seven
- [ ] Views return zero rows when signed out

### Auth
- [ ] Email provider enabled
- [ ] Your user created in the dashboard
- [ ] User UID copied
- [ ] Site URL set to `http://localhost:4200`
- [ ] Profile row seeded with your details and honest gaps

### Local project
- [ ] Node 20+, Angular CLI, Supabase CLI installed
- [ ] `supabase login` and `supabase link` done
- [ ] `database.types.ts` generated
- [ ] Environment files created with real values
- [ ] Environment files added to `.gitignore`
- [ ] App runs, magic link sign-in works

### Data
- [ ] At least one job row inserted and visible in the app
- [ ] Profile screen filled in with employment, skills and facts

### Sweeps, after the app works
- [ ] Supabase connector added in claude.ai
- [ ] Test insert and delete verified manually
- [ ] One sweep switched and verified
- [ ] Remaining three sweeps switched
- [ ] Google Sheet kept as fallback for one more week

### Later phases, not now
- [ ] Anthropic API key, for resume generation
- [ ] Vercel account, for hosting
- [ ] Supabase Storage bucket, for generated PDFs

---

## Where things usually go wrong

**"Permission denied for table jobs"** — RLS is on but no policy matched. Check `owner_id` on the row equals your user's UID. The schema defaults it to `auth.uid()`, so rows inserted from the SQL editor need the UID set explicitly, which is why the seed statements above include it.

**Empty jobs list but rows exist in Table Editor** — the rows have a different `owner_id` than the signed-in user. Run `select owner_id from jobs;` and compare to your UID.

**Magic link opens and immediately signs out** — Site URL mismatch. Set it to exactly `http://localhost:4200`, no trailing slash.

**Types out of date after a schema change** — re-run `supabase gen types`. Claude Code cannot do this for you because it needs your linked CLI session.

**Supabase project paused** — happens after roughly a week of no activity on the free plan. Restore it from the dashboard, nothing is lost. Once the sweeps run twice daily it will not happen.

---

## What is deliberately not here

**Hosting.** The spec keeps all configuration in environment files and the build a plain `ng build`, so deploying later is: connect the repo to Vercel, set two environment variables, done. Ask for the hosting guide when you are ready.

**Resume generation.** Needs an Anthropic API key and a serverless function, which only make sense once the app is deployed. The button exists and is disabled.

**Gmail drafting.** Stays in the manual sweep for now, where it already works.
