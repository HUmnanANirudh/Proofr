/** SAFE_MODE is on unless explicitly set to "false". While on, every send goes to TEST_RECIPIENT, never a founder. */
export const isSafeMode = (env: Record<string, string | undefined> = process.env) =>
  env.SAFE_MODE !== "false";

export function resolveRecipient(opts: {
  safeMode: boolean;
  testRecipient?: string;
  founderAddress?: string;
}): string {
  if (opts.safeMode) {
    if (!opts.testRecipient) throw new Error("SAFE_MODE is on but TEST_RECIPIENT is not set");
    return opts.testRecipient;
  }
  if (!opts.founderAddress) throw new Error("No verified email for this founder");
  return opts.founderAddress;
}
