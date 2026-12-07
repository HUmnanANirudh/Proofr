import { z } from "zod";

export const CredentialsSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(200),
  password: z.string().min(8, "Use at least 8 characters").max(200),
});

const attempts = new Map<string, number[]>();

/** At most 10 tries per key in 10 minutes. In memory, so it resets on restart and is per container. */
export function tooManyAttempts(key: string, now = Date.now()): boolean {
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  attempts.set(key, recent);
  return recent.length > 10;
}
