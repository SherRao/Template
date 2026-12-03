import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/** An example table. Replace it with the project's own, then run `pnpm db:generate`. */
export const items = pgTable("items", {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
