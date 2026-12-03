import { readdirSync } from "node:fs";
import { sql, type SQL } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createMemoryDb, MIGRATIONS_FOLDER, type Db } from "@/db/client";
import { createItem, listItems } from "@/db/items";

/** A raw query's rows. `execute` is untyped on a driver-agnostic client; PGlite and Neon both answer `{ rows }`. */
const rows = async <T>(db: Db, query: SQL) => ((await db.execute(query)) as unknown as { rows: T[] }).rows;

describe("the in-memory database", () => {
    it("has every migration in drizzle/ applied", async () => {
        const db = await createMemoryDb();
        const migrations = readdirSync(MIGRATIONS_FOLDER).filter((f) => f.endsWith(".sql"));
        const [applied] = await rows<{ count: number }>(
            db,
            sql`select count(*)::int as count from drizzle.__drizzle_migrations`,
        );
        expect(applied.count).toBe(migrations.length);
        const tables = await rows<{ table_name: string }>(
            db,
            sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
        );
        expect(tables.map((r) => r.table_name)).toEqual(["items"]);
    });

    it("starts empty each time", async () => {
        const first = await createMemoryDb();
        await createItem(first, "only in the first");
        expect(await listItems(await createMemoryDb())).toEqual([]);
    });
});

describe("items", () => {
    let db: Db;
    beforeEach(async () => {
        db = await createMemoryDb();
    });

    it("stores an item with an id and a creation time", async () => {
        const item = await createItem(db, "first");
        expect(item).toMatchObject({ id: expect.any(Number), name: "first" });
        expect(item.createdAt).toBeInstanceOf(Date);
    });

    it("lists items newest first", async () => {
        for (const name of ["a", "b", "c"]) await createItem(db, name);
        expect((await listItems(db)).map((i) => i.name)).toEqual(["c", "b", "a"]);
    });
});
