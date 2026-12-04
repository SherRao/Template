<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Agent guide

Rules for any AI agent (Claude Code, Codex, OpenCode, Cursor, …) working in this repo. Read it before changing anything. The block above comes from Next.js; leave it as it is.

Read these too:

- `docs/architecture.md`: how the code is laid out, how a request flows through it, and step-by-step guides for common changes.
- `docs/comments.md`: exactly how to comment code (functions, types, properties, unions, ambiguous code), with hard length limits. Read it before writing any comment.
- `docs/admin-panel.md`: how to connect this project to the owner's admin panel (SherRao/admin). Only needed if the owner edits the project's content by hand.
- `openspec/config.yaml` (`context`) and `openspec/specs/`: what this project is and what it must do. Read them before designing a feature.
- `README.md`: setup, scripts and releases, written for people.

## Always document what you add

**This rule has no exceptions.** Every new file, component, function, route, table, env var, script or feature is documented in the same PR, the same way the existing ones are. Work that isn't documented isn't done, however small it is. Before writing anything, open the nearest existing equivalent and match how it's documented.

| You added                                          | Document it in                                                                                                                                 | Match                                                    |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Any exported function, component, type or constant | A JSDoc comment above it, following `docs/comments.md` (short: 1–3 lines)                                                                      | `src/db/client.ts`, `src/db/items.ts`, `src/lib/site.ts` |
| A page, layout or error/not-found file             | A JSDoc comment on the component, and its row in `docs/architecture.md` (`src/app/`)                                                           | `src/app/error.tsx`                                      |
| A route handler (`route.ts`)                       | A JSDoc comment on each method (what it answers, status codes, caching), plus a row in `docs/architecture.md`                                  | `src/app/api/health/route.ts`                            |
| A table                                            | A JSDoc comment on the table, a row in `docs/architecture.md` (`src/db/`), and the README's Database section if people need to know            | `src/db/schema.ts`                                       |
| A new file or folder                               | Its row or section in `docs/architecture.md`, and the Map above if it's a new top-level folder                                                 | The existing tables in `docs/architecture.md`            |
| An env var                                         | `src/env.ts` (with a comment), `.env.example` (with a comment), the env table in `docs/architecture.md`, and the README if someone must set it | `DATABASE_URL`                                           |
| A `package.json` script                            | The README's Scripts table, and Commands above if agents should run it                                                                         | The existing rows                                        |
| A feature or behaviour change                      | Its OpenSpec change (synced into `openspec/specs/` on archive), plus the README if people use it                                               | `openspec/`, the README's sections                       |
| A new convention or common task                    | The rules in this file, and a step-by-step guide under "How to make common changes" in `docs/architecture.md`                                  | The existing guides                                      |
| A non-obvious decision inside code                 | An inline comment explaining _why_                                                                                                             | The comments in `next.config.ts`                         |

When you remove or rename something, remove or update its docs in the same PR. A doc that describes code that no longer exists is a bug. Before calling a change done, reread the diff and check each new or changed item against this table.

## Commands

| Command            | When                                                                           |
| ------------------ | ------------------------------------------------------------------------------ |
| `pnpm dev`         | Dev server on :3000, using an in-memory database when no `DATABASE_URL` is set |
| `pnpm lint`        | Oxlint. Warnings fail                                                          |
| `pnpm format`      | Oxfmt. Run it instead of formatting by hand                                    |
| `pnpm test`        | Vitest unit tests                                                              |
| `pnpm build`       | Production build, which is also the type check                                 |
| `pnpm test:e2e`    | Playwright against the build (run `pnpm build` first)                          |
| `pnpm db:generate` | Writes a migration after you change `src/db/schema.ts`                         |

**Before you call a change done**, run `pnpm lint && pnpm format:check && pnpm test && pnpm build && pnpm test:e2e`. Every one must pass. CI runs all of them, and the pre-push hook runs the first three. If one fails, fix the cause. Don't skip, loosen or delete the check.

## Map

```
src/
  app/            Routes (App Router): pages, layouts, route handlers, metadata files
    api/health/   GET /api/health: uptime check that queries the database
  db/             Database: schema.ts (tables), client.ts (getDb), one file of data functions per table
  lib/            Shared code that isn't data access (site.ts: name, version, public URL)
  env.ts          The only place that reads process.env (checked with zod)
drizzle/          Generated SQL migrations. Never edit one by hand
tests/unit/       Vitest: logic and data functions, run against an in-memory Postgres
tests/e2e/        Playwright: pages, flows, accessibility (axe), headers
scripts/          migrate.mts, plus the template's init-project.sh and setup-github.sh
openspec/         Specs (specs/) and proposed changes (changes/)
.claude/          Agent commands (/opsx:*) and skills (OpenSpec and design)
.github/          CI, release, CodeQL, Dependabot, issue and PR templates
```

`docs/architecture.md` explains every file.

## Workflow rules

- **Plan before building.** Features and anything that changes behaviour start as an OpenSpec change: `/opsx:explore` to think it through, `/opsx:propose` to write it, `/opsx:apply` to build it, `/opsx:archive` once it has merged. Bug fixes, refactors and copy tweaks don't need one.
- **Branches and PRs only.** Never push to `main` or `live`. `main` is protected by a ruleset that requires the six CI checks. `live` is production and changes only through the release workflow.
- **Conventional Commits** are checked by commitlint. Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`. The header can be at most 100 characters. PRs are squash-merged with the PR title as the commit message, so **the PR title must be a valid conventional commit too**. `feat` bumps the minor version and `fix` bumps the patch. Use `feat!:` or a `BREAKING CHANGE:` footer only when a change really breaks something.
- **Fill in the PR template**, including the Accessibility, Security and Privacy sections. Write it plainly: say what changed and why.
- **Release files belong to release-please.** Don't edit `CHANGELOG.md`, the `version` in `package.json` or `.release-please-manifest.json`.
- **Use pnpm only**, with the Node version in `.nvmrc`. Never commit another lockfile.
- **Document everything in the same PR.** See "Always document what you add" above. A PR that adds anything undocumented isn't ready to merge.

## Code rules

**TypeScript**

- Strict mode, no `any`, no `@ts-ignore` or `@ts-expect-error`, and no `!` after optional chains. Lint warnings fail CI.
- Don't disable a lint rule to get past it. Fix the code. If a disable is truly needed, turn off one rule on one line and give the reason in a comment.
- Check data with zod wherever it enters the app: env vars, request bodies, form data, answers from outside APIs, and stored JSON. Inside the app, trust the types.

**Style.** Match the existing code. Oxfmt owns formatting: 4 spaces, 120 columns, 2 spaces in YAML.

- Use arrow functions assigned to `export const`, components included.
- Use default exports only where Next.js or a tool requires them: `page`, `layout`, `error`, `not-found`, metadata files and config files. Everything else uses named exports.
- Import across folders with `@/…` and within a folder with `./…`.
- Comment by the rules in `docs/comments.md`:
    - Every export gets a JSDoc comment, with no exceptions. So does every non-obvious property, union member and piece of ambiguous code.
    - **Keep comments short.** 1 line for simple exports, 1–3 lines otherwise, and never longer than the code they describe.
    - Say _what it is_ or _why_, never _how_. Write in plain sentences, with no filler and no `@param` that only repeats the type.
- Name things after what they are in the product, not after the pattern: `listItems`, not `ItemService.getAll`.
- Keep it small. Don't add abstractions, options or layers for needs that don't exist yet.

**Next.js** (read `node_modules/next/dist/docs/` before using an API you're unsure of)

- Components are Server Components by default. Add `"use client"` only for interactivity, on the smallest component that needs it.
- `cacheComponents` is on. Pages are prerendered unless they read request data.
    - Cache a read with `"use cache"` plus `cacheTag`/`cacheLife`.
    - Expire it with `updateTag` from a Server Action, or with `revalidateTag(tag, { expire: 0 })` from a route handler.
    - Anything that must be fresh on every request calls `await connection()` or reads request APIs, and sits inside `<Suspense>` when it's part of a page.
- Use Server Actions for form posts from this app's own pages. Use route handlers (`route.ts`) for anything called from outside: webhooks, other services, the admin panel.

**Data**

- All database access goes through functions in `src/db/<table>.ts`, and each takes `db: Db` as its first argument so tests can pass an in-memory database. Only the edges call `getDb()`: pages, route handlers and actions. Never import a driver anywhere else.
- To change the schema, edit `src/db/schema.ts`, run `pnpm db:generate`, and commit the SQL and `drizzle/meta`. Never edit or delete a migration that has been committed; write a new one instead.
- Migrations must run on both PGlite (dev and tests) and Neon (production). Stick to standard Postgres.
- Without `DATABASE_URL`, the database lives in memory and empties on every restart. Never treat dev data as durable.

**Environment variables**

- Add each new variable to the schema in `src/env.ts`, to `.env.example` with a comment, and to the README if a person has to set it.
- Read variables only through `env` from `@/env`. The exceptions are `next.config.ts` and `scripts/`.
- Secrets never get a `NEXT_PUBLIC_` prefix and are never logged.

**Security**

- `next.config.ts` sends a strict Content-Security-Policy and other security headers. If you add an outside origin (an image host, a script, a font, an API the browser calls), change the CSP on purpose and say so in the PR.
- Route handlers and actions that change data check who is asking before doing anything else.
- Never pass untrusted data to `dangerouslySetInnerHTML`. Never log secrets, tokens or personal data.
- Don't add analytics or tracking beyond Vercel Analytics and Speed Insights without noting the privacy impact in the PR.

**Accessibility:** WCAG 2.1 AA.

- Use semantic HTML, with one `<h1>` per page and `<main id="main">`.
- Every control needs a label. Everything must work with the keyboard, with focus visible.
- Respect `prefers-reduced-motion` and keep colour contrast at AA.

**UI and design.** Use the skills in `.claude/skills`:

- `design-taste-frontend`: design direction.
- `prototype`: build several versions to compare before you commit to one.
- `emil-design-eng`: polish and motion.
- `review-animations`: review animation code.
- `web-design-guidelines`: a review pass that every UI task must finish with.

**Dependencies**

- Use what's already installed first. Ask before adding a runtime dependency.
- A package that needs an install script must be allowed in `pnpm-workspace.yaml` (`allowBuilds`).
- Every override needs a comment saying why it exists and when to drop it.

## Test rules

- **Unit** (`tests/unit/*.test.ts`, Vitest): logic, and data functions run against `createMemoryDb()` (a fresh, migrated PGlite). `next/cache` is mocked in `tests/unit/setup.ts`.
- **End to end** (`tests/e2e/*.spec.ts`, Playwright): runs against the production build on :3400, on desktop Chromium and a Pixel 7. Every page people can visit gets a test that it renders, an axe check with no violations, and tests for its main flows. Find elements by role and accessible name, not by CSS class.
- A bug fix comes with a test that fails without the fix.
- Never skip a test, weaken an assertion or add retries to get CI green.

## Keep these in sync

- CI job names in `.github/workflows/ci.yml` must match `required_checks` in `scripts/setup-github.sh` and the repo's live ruleset. After renaming a job, run `scripts/setup-github.sh` again, or PRs will wait forever on a check that never reports.
- The `package.json` scripts must match the README's Scripts table.
- The tooling is shared with the owner's other repos (SherRao/Template, Website, recipes, admin): CI, lint and format config, git hooks and commitlint. If you improve it here, say so in the PR so the change can be copied back to SherRao/Template.
