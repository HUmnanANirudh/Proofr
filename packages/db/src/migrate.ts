import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb } from "./client";

const { db, sql } = createDb(process.env.DATABASE_URL_UNPOOLED); // direct URL for migrations;
await sql`create extension if not exists vector`;
await migrate(db, { migrationsFolder: "./drizzle" });
console.log("migrations applied");
await sql.end();
