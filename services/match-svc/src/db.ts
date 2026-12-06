import { createDb } from "@coldmail/db";

let cached: ReturnType<typeof createDb>["db"] | undefined;

/** Lazy so importing the app (tests, `next build`) never needs DATABASE_URL. */
export const getDb = () => (cached ??= createDb().db);
