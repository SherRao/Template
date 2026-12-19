import { Pool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import path from "node:path";
import { env } from "@/env";
import * as schema from "./schema";

/** The database client: Neon in production, PGlite locally and in tests. Any Postgres driver fits. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/** The migrations `pnpm db:generate` writes, applied to the in-memory database on start. */
export const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

/** A fresh in-memory Postgres (PGlite) with the migrations applied. Its data is gone when the process stops. */
export const createMemoryDb = async (): Promise<Db> => {
    const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
        import("@electric-sql/pglite"),
        import("drizzle-orm/pglite"),
        import("drizzle-orm/pglite/migrator"),
    ]);
    const db = drizzle({ client: new PGlite(), schema });
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    return db;
};

/** A client for a Neon database over its WebSocket driver, which supports transactions. */
export const createNeonDb = (url: string): Db => {
    const pool = new Pool({ connectionString: url });
    // An idle connection can drop at any time. With no listener, Node treats the pool's "error" event as an uncaught
    // exception and stops the process; the pool itself recovers on the next query.
    pool.on("error", (error: Error) => console.error("database: idle connection failed", error));
    return drizzleNeon({ client: pool, schema });
};

let db: Promise<Db> | undefined;

/** The app's database: Neon when DATABASE_URL is set, otherwise an in-memory PGlite (dev, tests and CI). */
export const getDb = (): Promise<Db> => {
    db ??= env.DATABASE_URL ? Promise.resolve(createNeonDb(env.DATABASE_URL)) : createMemoryDb();
    return db;
};
