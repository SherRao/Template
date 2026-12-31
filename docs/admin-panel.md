# Connecting to the admin panel

The owner edits content for several projects from one admin panel: [SherRao/admin](https://github.com/SherRao/admin), at `admin.sherrao.tech`. This guide explains how to connect this project to it. Skip it unless the project has content the owner edits by hand, like site copy, lists or photos. For data that visitors create, use ordinary tables and actions (`docs/architecture.md`).

## How it works

The admin panel holds no project data and no storage credentials. Each project serves a **signed content API** under `/api/admin/v1/`, and the panel is just an editor for it. The project decides what's valid, keeps the history and publishes the changes.

```
admin.sherrao.tech  (signs in one GitHub account, renders editors from the manifest)
        │  HMAC-signed HTTPS
        ▼
<project>/api/admin/v1/
   GET  /manifest                               sections + editor layouts, upload rules, flags, whether saving is on
   GET  /sections/:key                          the stored JSON document + its version (and any schema issues)
   PUT  /sections/:key                          { data, version } → 200 { version, warnings } | 409 stale | 422 invalid | 503 read-only
   GET  /sections/:key/revisions?limit&offset   history, newest first
   POST /sections/:key/revisions/:id/restore    make a revision current again (recorded as a new save)
   POST /uploads/token                          Vercel Blob client token (browser uploads straight to the project's Blob)
   POST /uploads                                local fixture mode only: the file itself
```

**Content model (contract v1).** A project has a fixed set of **sections**, each stored as one JSON document.

- The project's zod schema checks a section on every save and every read.
- Each save stores the previous document as a revision and returns a new version string. The editor sends that version with its next save, so a save based on old content gets a 409 instead of overwriting newer work.
- The manifest describes each section's editor as plain data: field kinds `text`, `slug`, `number`, `checkbox`, `select`, `multiselect`, `group`, `list`, `strings`, `placeholder`, `upload`, `point` and `variant`. The panel needs no code per project.
- Many items, like a list of recipes, are a `list` field inside one section.

**Signing.** Every request carries two headers:

- `x-admin-timestamp`: the time in Unix seconds.
- `x-admin-signature`: an HMAC-SHA256, made with a shared secret, over `METHOD\nPATH?QUERY\nTIMESTAMP\nhex(sha256(body))`.

The project accepts any secret in its comma-separated `ADMIN_API_SECRETS`, which lets a secret be rotated without downtime. It refuses requests more than 5 minutes off its clock, and refuses everything when no secret is set. The API only ever talks to the panel's server, never a browser, so it sends no CORS headers.

## Where the code lives

The contract is the npm package [`@sherrao/admin-contract`](https://www.npmjs.com/package/@sherrao/admin-contract): types, signing and verification, using nothing but `node:crypto`. SherRao/admin owns and publishes it, and each project depends on an **exact version**.

- **The source** is in [SherRao/admin](https://github.com/SherRao/admin), in `packages/admin-contract`. Its README says how to use the package and what each kind of version bump means.
- **In a project**, `src/lib/admin-contract.ts` is a one-line re-export of the package, and the rest of the code imports it from there.
- **Two checks** are in each project's `tests/unit/admin-contract.test.ts` (in Tab, `src/lib/__tests__/admin-contract.test.ts`). One fails unless `package.json` names an exact version. The other signs fixed inputs with a fixed secret and compares the result with a known answer, so a package that signs differently from the panel fails.

To change the contract:

1. Change it in SherRao/admin, in `packages/admin-contract/src/index.ts`, and merge it. The next release there publishes the new version.
2. Bump the version in each project, with Dependabot's PR or `pnpm add --save-exact @sherrao/admin-contract@<version>`. The owner merges each bump by hand. Don't set up auto-merge for it.

Before a layout uses a new field kind, check that the panel that supports it is live. A major version is a breaking change, so plan it together with the panel instead of just merging the bump.

A breaking change to the wire format gets a new `/v2/` path and a new `CONTRACT_VERSION`. The panel marks any project that reports a different version as unavailable.

**Reference implementation:** use [SherRao/recipes](https://github.com/SherRao/recipes) `main`. It runs on this template's stack and has no leftover editor inside the site. Website also still contains its old built-in `/admin` editor and Auth.js sign-in, and a new project needs neither.

## Steps

### 1. Install the contract and copy the API side from recipes

Install the contract, pinned to an exact version:

```bash
pnpm add --save-exact @sherrao/admin-contract
```

Then create `src/lib/admin-contract.ts` with one line:

```ts
export * from "@sherrao/admin-contract";
```

**If the version is less than a day old,** pnpm holds it back (`minimumReleaseAge`), and `pnpm install --frozen-lockfile` fails in CI. `pnpm add` normally adds an exception to `pnpm-workspace.yaml` by itself. Commit it, or add it by hand if it's missing, as on a Dependabot PR:

```yaml
minimumReleaseAgeExclude:
    - "@sherrao/admin-contract@<version>"
```

Name the version, so later ones still wait, and remove the entry at the next bump. Waiting a day works too.

The left column is the path in recipes. Copy each file, then make the change listed.

| File                                                                                     | Change                                                                                    |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `src/lib/admin-api.ts`                                                                   | Nothing (`signed`, `signedSection`, `json`, `refuse`, `answerChange`)                     |
| `src/lib/content-admin.ts`                                                               | Save and restore with stale checks. Drop the cross-section checks if the project has none |
| `src/lib/upload-rules.ts`, `upload-authorization.ts`, `local-uploads.ts`, `blob-host.ts` | Only if the project accepts uploads                                                       |
| `src/app/api/admin/v1/**`                                                                | Nothing. Drop `uploads/` if the project has no uploads                                    |
| `src/app/uploads/[...path]/route.ts`                                                     | Only for uploads. It serves local fixture uploads                                         |
| `src/content/schema.ts`                                                                  | **Write your own:** the section keys and one zod schema per section                       |
| `src/content/editor-layout.ts`                                                           | **Write your own:** a `SectionLayout` per section, plus `UPLOAD_KINDS` and `FLAGS`        |
| `src/content/repository.ts`, `version.ts`                                                | Nothing much. This is the content store (database or fixtures), saving rules and versions |
| `src/content/index.ts`                                                                   | Your getters (`getX()`), cached with `"use cache"` and `cacheTag(contentTag(key))`        |
| `src/content/seed/`                                                                      | **Write your own:** a full copy of the content, used as fixtures                          |
| `src/db/schema.ts` (`content_sections`, `content_revisions`)                             | Add both tables to this project's schema, then run `pnpm db:generate`                     |
| `src/db/repository.ts`                                                                   | The database side of the content store                                                    |
| `scripts/seed-content.mts`                                                               | Copies the fixtures into the database (`pnpm db:seed`)                                    |

**Content sources.** `CONTENT_SOURCE=fixtures` (the default) reads `src/content/seed`. Locally, it keeps saves in memory. `CONTENT_SOURCE=db` reads the database. On Vercel, fixtures are read-only: the manifest reports saving as off, and writes get a 503. That's how tests and CI run without a database, and switching production back to `fixtures` is the rollback.

### 2. Env vars, config and the CSP

Add the following to `src/env.ts` and `.env.example`, using recipes' `.env.example` comments:

- `ADMIN_API_SECRETS`: comma-separated. Make each secret with `openssl rand -hex 32`.
- `CONTENT_SOURCE`: `fixtures` or `db`.
- `BLOB_READ_WRITE_TOKEN`: only for uploads. The Vercel Blob integration sets it.

For uploads, `next.config.ts` also needs:

- the Blob store's host in `img-src` and `images.remotePatterns`, which `blobStoreHost()` derives from the token;
- `localPatterns` for `/fixtures/**` and `/uploads/**`.

See recipes' `next.config.ts`. Name only your own store's host, never a wildcard.

### 3. Tests

- Copy `tests/unit/admin-contract.test.ts` **unchanged**. It holds the exact-version check and the known-answer signature test.
- Copy the `admin-api-*` unit tests and adapt them to your sections.
- Copy `tests/e2e/api/` (the signed client and the API specs), along with the second web server and `api` project in recipes' `playwright.config.ts`. The API tests change content, so they run against a separate copy of the build (`.next-api`, port 3210), one at a time. Add `.next-api/` to `.gitignore`, `.oxfmtrc.json` and `.oxlintrc.json`, as recipes does.

### 4. Register the project in the admin

In SherRao/admin, open a PR that adds the project to `REGISTERED` in `src/lib/projects.ts`:

```ts
{ id: "<project-id>", name: "<Display name>", apiBase: "https://<domain>/api/admin/v1", secretEnv: "PROJECT_<ID>_SECRET" }
```

Then set the same new secret in two places:

- in the admin's Vercel project, as `PROJECT_<ID>_SECRET`, in **Production only** (previews must manage nothing);
- in this project's `ADMIN_API_SECRETS`, in Production.

A project whose secret isn't set doesn't appear in the panel. Deploy both. The project should then show up at `admin.sherrao.tech`.

### 5. Edit locally

```bash
# this project, on fixtures (no database or Blob store needed)
ADMIN_API_SECRETS=dev-secret pnpm dev        # :3000
# in SherRao/admin, with .env.local:
#   ADMIN_PROJECTS=[{"id":"<project-id>","name":"<name> (local)","apiBase":"http://localhost:3000/api/admin/v1","secretEnv":"PROJECT_DEV_SECRET"}]
#   PROJECT_DEV_SECRET=dev-secret
pnpm dev                                     # :3001
```

`ADMIN_PROJECTS` replaces the registry, so a local panel never signs requests to production.

### 6. Rotate a secret

1. Add the new secret to the project: `ADMIN_API_SECRETS=old,new`. Deploy.
2. Switch the admin's `PROJECT_<ID>_SECRET` to the new secret. Deploy.
3. Remove the old secret: `ADMIN_API_SECRETS=new`. Deploy.

## Checklist

- [ ] `@sherrao/admin-contract` is a dependency with an exact version, and `src/lib/admin-contract.ts` re-exports it
- [ ] The exact-version and known-answer tests are copied unchanged and pass
- [ ] There's a zod schema, an editor layout and fixtures for every section
- [ ] `content_sections` and `content_revisions` are migrated (`pnpm db:generate`, then `pnpm db:migrate` in production)
- [ ] Getters are cached with `content:<key>` tags, and a save shows up on the next page load (an e2e test proves it)
- [ ] An unsigned or stale request gets a 401 that doesn't say why (e2e)
- [ ] The env vars are in `src/env.ts`, `.env.example` and the README, and the CSP and image hosts cover the Blob store if there are uploads
- [ ] The project is registered in SherRao/admin, with the secret set on both sides in Production only
