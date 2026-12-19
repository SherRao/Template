import { desc } from "drizzle-orm";
import type { Db } from "./client";
import { items } from "./schema";

/** One row of `items`, as stored. */
export type Item = typeof items.$inferSelect;

/** Every item, newest first. */
export const listItems = (db: Db): Promise<Item[]> =>
    db.select().from(items).orderBy(desc(items.createdAt), desc(items.id));

/** Adds an item and returns it as stored. */
export const createItem = async (db: Db, name: string): Promise<Item> => {
    const [item] = await db.insert(items).values({ name }).returning();
    return item;
};
