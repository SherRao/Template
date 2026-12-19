# How to comment code

Every rule here is mandatory. A comment should tell readers something they can't get from the code, then stop. Comments that are missing and comments that are too long both fail review.

## Length limits

| What                                                                                  | Limit                                                                                                  |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| JSDoc on a simple export (obvious name, short body)                                   | **1 line**                                                                                             |
| JSDoc on anything else                                                                | **1–3 lines**. If you need more, the code probably needs simplifying, or the detail belongs in `docs/` |
| JSDoc on a property or union member                                                   | **1 line**, inline above it                                                                            |
| Inline `//` comment                                                                   | **1–2 lines**                                                                                          |
| A file or module header (rare: only for a file with one clear job that isn't obvious) | **1–4 lines**                                                                                          |

At most 120 characters per line, which is Oxfmt's width. **A comment never runs longer than the code it describes, unless the code is a single line hiding a trap**, like a regex, a magic number or a workaround.

## What goes in a comment

Write about **what the code is for, and why**. Never restate how it works, because the code already shows that.

Every comment answers one of these questions:

- **What is it?** For an export: what it returns, makes or represents, in product terms.
- **Why this way?** A reason, a constraint, or a bug or limitation you're working around.
- **What would surprise a reader?** Side effects, ordering, caching, when it throws, units, ranges, what `null` or an empty value means.

Never write:

- **A restatement of the name or signature.** `/** Gets the user. */` on `getUser`. If the name says it all, write the one-line "what is it" and nothing more.
- **A walk through the steps.** `// loop over the items, then filter, then map`.
- **History.** `// changed from X`, `// new`, `// fixed bug`. That belongs in git and the PR.
- **Parameter lists that repeat the types.** Don't add `@param db the database` or `@returns a Promise`. Use `@param` only when a parameter has a rule the type doesn't show.
- **Filler.** "This function is responsible for…", "Note that…", "Simply…", "It's important to…".
- **Commented-out code, or TODOs without an owner and a reason.** Use `// TODO(<who>): <why it can't be done yet>`, or open an issue.

## What must be documented

| Thing                                                                                                                                                              | Required                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| Every **exported** function, component, constant, type or interface                                                                                                | JSDoc (`/** … */`), even if it's one line                             |
| Every **type or interface property** whose meaning, unit, format or empty value isn't obvious from its name and type                                               | A 1-line JSDoc above the property                                     |
| Every **union member or discriminated variant** that isn't obvious                                                                                                 | A 1-line JSDoc above the member                                       |
| Every **table and column** whose meaning isn't obvious                                                                                                             | JSDoc on the table, and a 1-line comment on any column that needs one |
| Every **route handler method**                                                                                                                                     | What it answers: success, each error status, caching                  |
| **Ambiguous code**: regexes, magic numbers, bit tricks, ordering that matters, workarounds, deliberately empty `catch` blocks, anything a reviewer would ask about | An inline comment saying _why_                                        |
| Every **lint disable** or **override**                                                                                                                             | The reason, and when it can be removed                                |

Not required: private helpers whose name and 1–5 lines of body say it all, and obvious props like `children`, `id` or `name`.

## Examples

### Functions

```ts
// ✅ One line. The name says how; the comment says what it returns and in what order.
/** Every item, newest first. */
export const listItems = (db: Db) => db.select().from(items).orderBy(desc(items.createdAt));

// ❌ Eight lines for one line of code.
/**
 * This function retrieves all of the items from the database.
 * It uses the provided database instance to perform a select query
 * on the items table, and then orders the results by their creation
 * date in descending order so that the newest items appear first.
 *
 * @param db - The database instance to use for the query.
 * @returns A promise that resolves to an array of items.
 */
```

```ts
// ✅ The surprising part (what happens without DATABASE_URL) is the whole comment.
/** The app's database: Neon when DATABASE_URL is set, otherwise an in-memory PGlite (dev, tests and CI). */
export const getDb = (): Promise<Db> => { … };
```

### Types and properties

```ts
// ✅ Say what the type is, and document only the properties that need it.
/** A save the editor sends. */
export type SectionSave = {
    data: unknown;
    /** The version the editor loaded, or null if the section was never saved. */
    version: string | null;
};

/** A point on an image, in percent of its width and height (0–100). */
export type Point = { x: number; y: number };

// ❌ Comments that repeat the type.
export type SectionSave = {
    /** The data. */
    data: unknown;
    /** The version string. */
    version: string | null;
};
```

### Unions and variants

```ts
/** How the editor uploads files. */
export type UploadMode =
    /** Straight to Vercel Blob, with a token from the site. */
    | "blob"
    /** Through the site itself (local development). */
    | "local"
    | "off";
```

### Ambiguous code

```ts
// ✅ Why, in one line.
// Vercel and .env files often leave a variable declared but blank, so "" counts as unset.
const optional = (schema) => z.preprocess((v) => (v === "" ? undefined : v), schema.optional());

// ✅ A magic number gets its meaning.
const SIGNATURE_WINDOW = 300; // seconds a request's timestamp may be off the server's clock

// ✅ A deliberately empty catch says why.
} catch {
    // An unreadable body counts as no body; the caller answers 422.
}

// ❌ A comment that restates the code.
// Check if the value is an empty string and return undefined if it is.
```

### Components

```tsx
// ✅ One line on what it shows, plus anything surprising about its props.
/** Shown when a page throws while rendering. `retry` renders the segment again. */
const ErrorPage = ({ error, retry }: { error: unknown; retry: () => void }) => …
```

### Config and workarounds

```ts
// ✅ The reason, and when to undo it.
// Off on purpose: with it on (Next 16.4), the first load after revalidateTag(tag, { expire: 0 }) serves the old page.
partialPrefetching: false,
```

## Self-check before committing

1. Does every new export, every non-obvious property and every ambiguous line have a comment?
2. Is every comment within its length limit? Cut any sentence that restates the code, the name or the type.
3. Does each comment say _what it is_ or _why_, never _how_?
4. Did you update the comments on code you changed? A comment that's no longer true is worse than none.
