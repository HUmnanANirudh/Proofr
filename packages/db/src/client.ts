import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export function createDb(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = postgres(url, { max: 5, prepare: false }); // pooled Neon URL = pgbouncer: no prepared statements;
  return { db: drizzle(sql, { schema }), sql };
}

let shared: ReturnType<typeof createDb>["db"] | undefined;
/** One lazy, shared connection. Importing an app never needs DATABASE_URL until the first query. */
export const getDb = () => (shared ??= createDb().db);
