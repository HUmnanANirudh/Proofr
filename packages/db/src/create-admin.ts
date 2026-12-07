import { ensureAdmin } from "./accounts";

// pnpm --filter @proofr/db create-admin <email> <password>   (or ADMIN_EMAIL and ADMIN_PASSWORD in the environment)
const email = process.argv[2] ?? process.env.ADMIN_EMAIL;
const password = process.argv[3] ?? process.env.ADMIN_PASSWORD;
if (!email || !password || password.length < 8) {
  console.error("Give an email and a password of at least 8 characters.");
  process.exit(1);
}
const admin = await ensureAdmin(email, password);
console.log(`admin account ready: ${admin.email}`);
process.exit(0);
