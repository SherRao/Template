<div align="center">

# template

**A blank full-stack starting point.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

</div>

---

<!-- BEGIN:template -->

## 🧩 Using this template

Next.js, Drizzle and Neon, with the CI, release flow and agent tooling of the other projects. `scripts/init-project.sh` removes this section.

1. Click **Use this template** on GitHub, clone the new repo, and name the project:

    ```bash
    scripts/init-project.sh my-project "One line on what it is."
    pnpm install && pnpm test
    git commit -am "chore: set up my-project from the template"
    git push
    ```

    This renames the package, the site and this README, resets the version to `0.0.0`, and fills in `openspec/config.yaml` (finish its `TODO` line). It refuses to run twice.

2. Apply the GitHub settings a template doesn't copy (merge options, Actions permissions, security features, the `live` branch, the `Default` ruleset that requires CI, Dependabot's labels):

    ```bash
    scripts/setup-github.sh                         # the current repo, or pass owner/repo
    scripts/setup-github.sh --description "..." --homepage https://...
    ```

    It's safe to run again. Rulesets need a public repo or GitHub Pro; without them it warns and carries on.

3. Create the Vercel project from the repo and set its production branch to `live`.
4. Add the Neon integration in Vercel (it sets `DATABASE_URL`), then create the tables: `DATABASE_URL=... pnpm db:migrate`.
5. Plan the first feature with `/opsx:explore`, then `/opsx:propose`.

<!-- END:template -->

## 🚀 Getting started

Requires Node.js 26 (see `.nvmrc`) and [pnpm](https://pnpm.io).

```bash
pnpm install
cp .env.example .env.local   # optional: everything works with no variables set
pnpm dev                     # http://localhost:3000
```

`GET /api/health` answers `{ "status": "ok", "version": "..." }` once the database answers.

## 🗄️ Database

The schema is in `src/db/schema.ts` (one example table, `items`), and the migrations made from it are in `drizzle/`.

- With `DATABASE_URL` set, the app uses that Neon database (`src/db/client.ts`).
- Without it, the app uses an in-memory Postgres ([PGlite](https://pglite.dev)) with the migrations applied. It starts empty and is gone when the server stops, so development, tests and CI need no database.

```bash
pnpm db:generate                   # after changing src/db/schema.ts: write a new migration into drizzle/
DATABASE_URL=... pnpm db:migrate   # create or update the tables
```

Without `DATABASE_URL`, `db:migrate` stops with an error and changes nothing.

## 🧰 Scripts

| Command             | What it does                                      |
| ------------------- | ------------------------------------------------- |
| `pnpm dev`          | Start the dev server                              |
| `pnpm build`        | Build for production, with type checking          |
| `pnpm start`        | Serve the production build                        |
| `pnpm lint`         | Run Oxlint (warnings fail)                        |
| `pnpm format:check` | Check formatting with Oxfmt (`pnpm format` fixes) |
| `pnpm test`         | Run unit tests (Vitest)                           |
| `pnpm test:e2e`     | Run end-to-end tests against the production build |
| `pnpm db:generate`  | Write a migration from `src/db/schema.ts`         |
| `pnpm db:migrate`   | Apply the migrations to `DATABASE_URL`            |

Run `pnpm build` before `pnpm test:e2e`, and `pnpm exec playwright install chromium` once.

## 🤝 Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org) (checked by commitlint). Code is linted with Oxlint and formatted with Oxfmt. Changes start as OpenSpec proposals (`/opsx:explore`, `/opsx:propose`).

How the code is laid out and the rules for changing it (for people and AI agents alike) are in [`AGENTS.md`](AGENTS.md) and [`docs/architecture.md`](docs/architecture.md). To manage the project's content from the owner's admin panel, see [`docs/admin-panel.md`](docs/admin-panel.md).

## 🚢 Releasing

`live` is production (Vercel deploys it). Don't push to it directly.

1. Merge PRs into `main`. [release-please](https://github.com/googleapis/release-please) keeps a release PR open with the next version and changelog.
2. When you're ready to ship, merge the release PR. This tags the release and merges it into `live`, which deploys.

---

<div align="center">
<sub>made in waterloo, on 🍁</sub>
</div>
