# Architecture

How the code is laid out, how it runs, and how to make common changes. The rules for writing code are in `AGENTS.md`. This file explains how things work.

## The stack

| Layer      | Choice                                          | Notes                                                                     |
| ---------- | ----------------------------------------------- | ------------------------------------------------------------------------- |
| Framework  | Next.js 16 App Router, React 19                 | `cacheComponents` on. Pages are prerendered unless they read request data |
| Language   | TypeScript 7, strict                            | `pnpm build` is the type check                                            |
| Database   | Postgres through Drizzle ORM                    | Neon in production, in-memory PGlite everywhere else                      |
| Validation | zod 4                                           | Env vars, and any data that comes into the app                            |
| Hosting    | Vercel                                          | Production deploys from the `live` branch, and every PR gets a preview    |
| Telemetry  | Vercel Analytics, Speed Insights                | Mounted in the root layout                                                |
| Quality    | Oxlint, Oxfmt, Vitest, Playwright + axe, CodeQL | All run in CI                                                             |

## Files

### `src/app/`: routes

The App Router maps folders to URLs. A folder holds `page.tsx` (a page), `route.ts` (an API endpoint), and optionally `layout.tsx`, `loading.tsx`, `error.tsx`. A folder whose name starts with `_` is private: it holds code but never becomes a route.

| File                  | What it does                                                                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layout.tsx`          | The root layout: `<html lang>`, site-wide metadata (title template `%s · <name>`, description, Open Graph), the light/dark theme colour, and Vercel Analytics and Speed Insights |
| `page.tsx`            | The home page. A placeholder until the project has one                                                                                                                           |
| `not-found.tsx`       | The 404 page, shown for unknown URLs and wherever code calls `notFound()`                                                                                                        |
| `error.tsx`           | The fallback when rendering throws. It's a client component that logs the error and offers a retry                                                                               |
| `globals.css`         | A small reset and the light/dark colours (`prefers-color-scheme`). There's no CSS framework yet                                                                                  |
| `robots.ts`           | `robots.txt`: allows everything and points to the sitemap                                                                                                                        |
| `sitemap.ts`          | `sitemap.xml`. Add each public page to it                                                                                                                                        |
| `icon.svg`            | The favicon, which Next serves and links automatically                                                                                                                           |
| `api/health/route.ts` | `GET /api/health`: `{ status, version }`, 200 when `select 1` succeeds and 503 when it doesn't. Never cached                                                                     |

### `src/db/`: the database

| File        | What it does                                                                                                                                                                                                                                                                                |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schema.ts` | The Drizzle tables. `items` is an example: replace it with the project's own tables                                                                                                                                                                                                         |
| `client.ts` | `getDb()` returns the app's database: Neon (WebSocket `Pool`, which supports transactions) when `DATABASE_URL` is set, otherwise a PGlite created once per server process with every migration applied. `createMemoryDb()` makes a fresh one for tests. `Db` is the type both drivers share |
| `items.ts`  | Data functions for `items` (`listItems`, `createItem`). The pattern is one file per table, with each function taking `db` first                                                                                                                                                             |

How `getDb()` decides:

```
getDb()
  ├─ DATABASE_URL set → Neon Pool (production, or local against a real database)
  └─ unset            → new PGlite() + migrate(drizzle/)   (dev server, e2e, CI)
                         kept for the life of the process, empty on every start
```

Two settings in `next.config.ts` exist only for PGlite:

- `serverExternalPackages: ["@electric-sql/pglite"]` loads PGlite from `node_modules` rather than the bundle, so it can find its WebAssembly files.
- `outputFileTracingIncludes` ships `drizzle/` with the server, so the in-memory database can apply the migrations at runtime.

The migrations come from `pnpm db:generate`, which compares `schema.ts` with `drizzle/meta` and writes the SQL into `drizzle/`. In production, `pnpm db:migrate` (`scripts/migrate.mts`) applies them to `DATABASE_URL`. It isn't part of the build: run it before deploying a release that needs the new tables.

### `src/env.ts`: environment variables

The env schema is parsed with zod when the module loads. A bad value throws one error that names every problem. An empty string counts as unset, because Vercel and `.env` files often leave a variable declared but blank.

| Variable                        | Used for                                                   |
| ------------------------------- | ---------------------------------------------------------- |
| `DATABASE_URL`                  | Neon. Without it, the database is in memory                |
| `SITE_URL`                      | The public address for metadata, robots and the sitemap    |
| `VERCEL_PROJECT_PRODUCTION_URL` | Set by Vercel. It's the fallback when `SITE_URL` isn't set |

### `src/lib/`: shared code

`site.ts` holds the site's `name` and `description` (`scripts/init-project.sh` sets them), the `version` from `package.json`, and `siteUrl`. `siteUrl` is the first of these that's set: `SITE_URL`, then `https://$VERCEL_PROJECT_PRODUCTION_URL`, then `http://localhost:3000`.

Put code here that pages, routes and data functions share but that isn't database access: formatting, small pure helpers, outside API clients. Once the project grows, group related code into a folder named for its subject (`src/content/`, `src/billing/`) rather than letting `lib/` sprawl.

### `next.config.ts`

- **Security headers on every route.**
    - `X-Content-Type-Options: nosniff`.
    - `Referrer-Policy: strict-origin-when-cross-origin`.
    - `X-Frame-Options: DENY`.
    - A Content-Security-Policy that allows only this site's own origin, `data:` images, and inline scripts and styles. Inline is allowed because nonces would force every page to render per request, which rules out prerendering. In development `unsafe-eval` is added too, for React's debugging tools.
- `cacheComponents: true` turns on Cache Components (`"use cache"`, `cacheTag`, prerendering by default).
- `partialPrefetching: true`. If you expire cache tags with `{ expire: 0 }` and the next page load still shows old content, look here first. The recipes project had to turn it off for that reason (Next 16.4).
- `images.formats`: AVIF and WebP. Add `remotePatterns` for each outside image host. Never use a wildcard, because that lets other sites use your image optimizer.

## How a request flows

```
browser ──► Vercel edge ──► next.config headers (CSP, etc.)
                              │
                              ├─ prerendered page / cached segment ──► served from the cache
                              │
                              └─ dynamic (connection(), cookies(), headers(), uncached data)
                                    │
                                    ├─ page.tsx (Server Component) ──► src/db/<table>.ts ──► getDb() ──► Neon | PGlite
                                    ├─ route.ts (API)              ──► the same
                                    └─ Server Action ("use server") ──► the same ──► updateTag(...) ──► next load is fresh
```

## Tests

| Kind       | Where                  | Runs against                                                                                                                       |
| ---------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Unit       | `tests/unit/*.test.ts` | Plain Node. Data functions get a fresh `createMemoryDb()`, and `next/cache` is mocked (`setup.ts`)                                 |
| End to end | `tests/e2e/*.spec.ts`  | `pnpm start --port 3400` (the production build) with `DATABASE_URL=""`, in two projects: desktop Chromium (1440×900) and a Pixel 7 |

The e2e suite already covers the home page (it renders, has a title and description, passes axe, and sends the security headers), the 404 page, `/api/health` and `robots.txt`. `tests/e2e/home.spec.ts` has an `expectAccessible(page)` helper (WCAG 2.1 A and AA tags). Move it into a shared file once a second spec needs it.

## Tooling and CI

**Git hooks** (Husky):

- `pre-commit` runs lint-staged: Oxfmt and `oxlint --fix` on the staged files.
- `commit-msg` runs commitlint.
- `pre-push` runs lint, the format check and the unit tests.

**CI** (`.github/workflows/ci.yml`) runs on every PR and on pushes to `main`. Each job uses the composite `.github/actions/setup`, which installs pnpm (pinned there, because `packageManager` broke Vercel builds), installs Node from `.nvmrc`, and runs `pnpm install --frozen-lockfile`.

| Job (and required check)     | Runs                                                                          |
| ---------------------------- | ----------------------------------------------------------------------------- |
| Static Checks - Linting      | `pnpm lint`                                                                   |
| Static Checks - Formatting   | `pnpm format:check`                                                           |
| Testing - Unit & Integration | `pnpm test`                                                                   |
| Build - Type Checking        | `pnpm build`                                                                  |
| Testing - End-to-End         | Chromium install, build, `pnpm test:e2e`. Uploads `test-results/` if it fails |
| Lint commit message          | commitlint over the PR's commits (or the pushed range)                        |

**Other workflows:**

- `codeql.yml` runs security analysis on PRs, on `main` and weekly. It isn't a required check.
- `auto-assign.yml` assigns each PR to its author, unless the author is a bot.
- `release.yml` handles releases (below).

**Dependabot** sends weekly npm and Actions updates, with `chore(deps)` and `ci(deps)` commit prefixes so they pass commitlint.

**Releases:**

```
PRs ──squash──► main ──► release-please keeps "chore(main): release x.y.z" PR open
                                          │ merge when ready to ship
                                          ▼
                          tag vX.Y.Z + GitHub release ──► release.yml merges the tag into live ──► Vercel deploys
```

**GitHub settings** aren't stored in files. `scripts/setup-github.sh` applies them:

- merge options (squash only, auto-merge, delete branches after merge);
- Actions permissions;
- security features;
- the `live` branch;
- the `Default` ruleset on `main` (no deletion, no force-push, the six checks above, code quality);
- labels.

It's safe to run more than once.

## How to make common changes

### Add a page

1. Create `src/app/<path>/page.tsx` with a default-exported arrow-function component, plus `export const metadata = { title: "…" }`. The layout's template turns that into `… · <site name>`.
2. Use `<main id="main">` with a single `<h1>`.
3. If it's public, add it to `src/app/sitemap.ts`.
4. Add `tests/e2e/<page>.spec.ts`: it renders, axe passes, and its main flows work.

### Add a table and its data functions

1. Add the table to `src/db/schema.ts` with a JSDoc comment. Use `timestamp(..., { withTimezone: true })` for times.
2. Run `pnpm db:generate` and read the SQL it wrote. Commit `drizzle/*.sql` and `drizzle/meta/`.
3. Create `src/db/<table>.ts` with functions that take `db: Db` first. Export the row type as `typeof table.$inferSelect`.
4. Add unit tests in `tests/unit/` using `createMemoryDb()`.
5. Once the change has shipped, run `DATABASE_URL=... pnpm db:migrate` against production. Run it before merging the release PR if the code needs the table straight away.

### Read data on a page

- **Fresh on every request:** `await connection()` (or any request API), then `getDb()` and your data function. Wrap the component in `<Suspense>` so the rest of the page can still prerender.
- **Cached until something changes:** put the read in a function with `"use cache"` and `cacheTag("<tag>")`, and expire the tag wherever the data changes (see the next section).

### Change data from a form

1. Write a Server Action (`"use server"`) in a file next to the route, e.g. `src/app/<path>/actions.ts`.
2. Parse the `FormData` with zod. Send field errors back to the form rather than throwing.
3. Check who is asking, if the action isn't public.
4. Call the data function with `await getDb()`.
5. Call `updateTag("<tag>")` for each cached read it changes.
6. Add an e2e test that fills in and submits the form.

### Add an API endpoint

Create `src/app/api/<name>/route.ts` exporting `GET`, `POST`, and so on.

- Parse the body with zod and answer `Response.json(...)` with the right status code.
- Set `Cache-Control: no-store` when the answer must never be cached.
- Check who is calling before anything else (a signature, a session, a token).
- Cover the endpoint with e2e tests using Playwright's `request` fixture.

### Add an env var

1. Add it to the schema in `src/env.ts` (use `optional(...)` if it isn't required).
2. Add it to `.env.example` with a comment saying what it is and where it comes from.
3. Add it to the README if someone has to set it.
4. Add a case to `tests/unit/env.test.ts` if it has a rule worth checking.
5. Set it in Vercel, for each environment that needs it.

### Allow an outside origin

Images go in `images.remotePatterns` plus `img-src`. Scripts go in `script-src`, fonts in `font-src`, and APIs the browser calls in `connect-src`. Name the exact host, never a wildcard. Say so in the PR's Security section.

### Connect to the admin panel

See `docs/admin-panel.md`.
