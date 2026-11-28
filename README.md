# SWITCH

A personal job search tracker that replaces a Google Sheet. Job postings are
captured by Claude sweeps into Supabase Postgres. This Angular app is how the
postings are read, filtered and acted on.

Single user. No multi-tenancy, no teams, no sharing.

---

## Running it locally

```bash
npm install
```

Then create the two environment files, which are gitignored and never committed:

```bash
cp src/environments/environment.template.ts src/environments/environment.ts
cp src/environments/environment.template.ts src/environments/environment.development.ts
```

Fill in `supabaseUrl` and `supabaseAnonKey` in both from the Supabase dashboard
under Project Settings, API. Set `production: true` in `environment.ts` and
`production: false` in `environment.development.ts`.

```bash
npm start
```

Then open http://localhost:4200. The development build swaps
`environment.development.ts` in; `ng build` uses `environment.ts`.

Until the values are filled in the app still loads, and the login page says what
is missing rather than showing a blank screen.

On boot the configured project URL is logged to the console, so it is obvious at
a glance which project the client is pointed at. The anon key is not logged.

## Signing in

There is no sign up. The single user is created in the Supabase dashboard under
Authentication, Users.

Two ways in, both on `/login`:

- **Email and password**, the primary route. The user needs a password set on it
  in the dashboard, otherwise this returns "Invalid login credentials".
- **A magic link**, as a fallback. Links are single use and expire in an hour.
  Mail scanners and link previewers sometimes fetch the link before you do,
  which consumes it and produces `otp_expired`. If that keeps happening, use the
  password.

A failed link redirects back with its reason in the URL, and the login page
shows that reason rather than silently bouncing.

## Environment and the anon key

`supabaseAnonKey` is a public key and ships in the browser bundle. That is safe
**only because Row Level Security is enabled on every table**, so a request
without a session reads nothing.

Confirm it: with the app signed out, query any table or view with the anon key
and check that zero rows come back.

## Database

The SQL in `supabase/` is run by hand in the Supabase SQL editor, in this order.
Nothing in this repo executes it for you.

| File           | What it does                                                     |
| -------------- | ---------------------------------------------------------------- |
| `schema.sql`   | Enums, tables, indexes and the updated_at trigger                |
| `policies.sql` | Enables RLS and adds an owner-only policy per table              |
| `views.sql`    | `v_jobs`, `v_follow_up_queue`, `v_response_rate`, `v_gap_report` |
| `seed.sql`     | Optional sample rows, empty by default                           |

**Run `policies.sql` immediately after `schema.sql` and before inserting any
data.** A table without a policy is world readable, and the anon key is public.

Views inherit RLS from their base tables when created by the table owner. After
creating them, query each one while signed out and confirm zero rows.

### Regenerating types

After any schema change:

```bash
supabase gen types typescript --project-id <your-project-ref> > src/app/core/supabase/database.types.ts
```

That file is listed in `.prettierignore` so it stays exactly as the CLI writes
it and regenerating never produces a formatting-only diff.

`src/app/core/supabase/v-jobs.row.ts` describes the `v_jobs` row by composing
the generated `jobs` and `applications` row types, because the generated file
had an empty `Views` block when it was first produced. Once the types are
regenerated against a database that has the views, that file can collapse to:

```ts
export type VJobRow = Tables<'v_jobs'>;
```

## How it is put together

```
src/app/
  core/
    supabase/   client, generated types, the v_jobs row shape
    auth/       auth service, route guards, redirect error parsing
    models/     domain types, filter and URL mapping, jsonb readers
    services/   jobs, applications, profile, insights, resume stub, toast
    utils/      dates, freshness, score bands
  features/     auth, jobs, applications, profile, insights
  shared/ui/    page-header, empty-state, skeleton, score-badge,
                status-chip, freshness-pill, field-row, stat-tile,
                string-list-editor
  styles/       _tokens.scss, _typography.scss, styles.scss
```

Some things worth knowing before changing it:

- **Standalone components only, signals for state, `OnPush` everywhere.** No
  NgModules, no global store. Page components own their own signals.
- **Freshness is computed at render time** from `posted_at`, never stored. A job
  with no stated date reads "Date not stated", never a blank.
- **Filters live in the URL.** A filter sitting at its default is left out, so
  `/jobs` and the fully spelled out URL mean the same thing.
- **The freshness window filters on `coalesce(posted_at, captured_at::date)`,**
  written as the `or()` PostgREST understands, so a job with no stated date
  still appears, judged by when it was captured.
- **One mapping per shape.** `mapJob` in `jobs.service.ts` is the only place
  `v_jobs` rows become domain objects.
- **jsonb is read defensively.** `score_breakdown` and the profile's list
  columns are validated before use, because the database cannot promise their
  shape.
- **Dates go through `date.util.ts`.** `toIsoDate` uses the local calendar;
  `toISOString` would convert to UTC first and shift every date by a day east
  of Greenwich.
- **Every service surfaces errors through `ToastService`.** Nothing is swallowed.
- **Chart.js is registered in the insights feature,** not `app.config`, so it is
  bundled with that lazy route instead of the initial download.

## Phase B, not built

Deliberately left as a seam:

- `resumes` table and `ResumeService`, whose `generate` rejects
- The "Generate tailored resume" button, rendered disabled with the tooltip
  "Available in a later phase"
- `recruiter_email` and `mail_drafted` are stored and displayed read only. There
  is no compose UI

## Commands

| Command                                          | What it does                        |
| ------------------------------------------------ | ----------------------------------- |
| `npm start`                                      | Dev server on http://localhost:4200 |
| `npm run build`                                  | Production build into `dist/`       |
| `npm test`                                       | Unit tests                          |
| `npx prettier --write "src/**/*.{ts,html,scss}"` | Format                              |

## Deployment

There is none configured, on purpose. The build is a plain `ng build` with all
configuration in environment files, so hosting later is: connect the repo,
set the two environment values, deploy.
