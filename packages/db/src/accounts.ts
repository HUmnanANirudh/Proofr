import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "./client";
import { accounts } from "./schema";

export type Account = { id: number; email: string; role: "user" | "admin" };

const hash = (password: string, salt: string) => scryptSync(password, salt, 64).toString("hex");

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${hash(password, salt)}`;
}

export function checkPassword(password: string, stored: string): boolean {
  const [salt, expected] = stored.split(":");
  if (!salt || !expected) return false;
  const given = Buffer.from(hash(password, salt), "hex");
  const want = Buffer.from(expected, "hex");
  return given.length === want.length && timingSafeEqual(given, want);
}

export const normaliseEmail = (email: string) => email.trim().toLowerCase();

/** Returns null when the email is already taken. */
export async function createAccount(
  email: string,
  password: string,
  role: Account["role"] = "user",
): Promise<Account | null> {
  const [row] = await getDb()
    .insert(accounts)
    .values({ email: normaliseEmail(email), passwordHash: hashPassword(password), role })
    .onConflictDoNothing()
    .returning({ id: accounts.id, email: accounts.email, role: accounts.role });
  return row ?? null;
}

/** The account when email and password match, otherwise null (the caller never says which was wrong). */
export async function authenticate(email: string, password: string): Promise<Account | null> {
  const [row] = await getDb()
    .select()
    .from(accounts)
    .where(eq(accounts.email, normaliseEmail(email)));
  // Hash even when the email is unknown, so the response time does not reveal which emails exist.
  const ok = checkPassword(password, row?.passwordHash ?? `${"0".repeat(32)}:${"0".repeat(128)}`);
  return row && ok ? { id: row.id, email: row.email, role: row.role } : null;
}

/** Creates the admin, or resets its password and role if the email already has an account. */
export async function ensureAdmin(email: string, password: string): Promise<Account> {
  const values = { passwordHash: hashPassword(password), role: "admin" as const };
  const [row] = await getDb()
    .insert(accounts)
    .values({ email: normaliseEmail(email), ...values })
    .onConflictDoUpdate({ target: accounts.email, set: values })
    .returning({ id: accounts.id, email: accounts.email, role: accounts.role });
  return row!;
}
