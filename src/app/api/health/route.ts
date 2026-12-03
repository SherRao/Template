import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { version } from "@/lib/site";

/** Uptime check: 200 with the version when the database answers, 503 when it doesn't. */
export const GET = async () => {
    // Checked on every request, never prerendered at build time.
    await connection();
    const headers = { "Cache-Control": "no-store" };
    try {
        const db = await getDb();
        await db.execute(sql`select 1`);
        return Response.json({ status: "ok", version }, { headers });
    } catch (error) {
        console.error("health: database check failed", error);
        return Response.json({ status: "error", version }, { status: 503, headers });
    }
};
