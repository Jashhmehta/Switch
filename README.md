# Switch

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.31.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

---

## SWITCH

A personal job search tracker. Job postings are captured by Claude sweeps into
Supabase Postgres. This Angular app is how they are read, filtered and acted on.

### Running it locally

1. `npm install`
2. Copy `src/environments/environment.template.ts` to both
   `src/environments/environment.ts` (production, `production: true`) and
   `src/environments/environment.development.ts` (`production: false`), then
   fill in `supabaseUrl` and `supabaseAnonKey` from the Supabase project
   settings. Both files are gitignored.
3. `npm start`, then open http://localhost:4200

Until those values are filled in, the app still loads and the login page says
what is missing.

### Why the anon key is in the bundle

`supabaseAnonKey` is a public key and ships in the browser bundle. That is safe
**only because Row Level Security is enabled on every table**, so a request
without a session reads nothing. Run `supabase/policies.sql` immediately after
`supabase/schema.sql` and before inserting any data, then verify by querying
each table and view while signed out and confirming zero rows.

### Database

The SQL in `supabase/` is run by hand in the Supabase SQL editor, in this order:
`schema.sql`, `policies.sql`, `views.sql`. Nothing in this repo executes it.
