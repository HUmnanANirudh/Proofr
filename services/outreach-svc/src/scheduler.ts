import { createHmac, timingSafeEqual } from "node:crypto";
import {
  companies,
  currentUser,
  drafts,
  getDb,
  people,
  runAs,
  sendJobs,
  sendingSettings,
} from "@proofr/db";
import {
  DEFAULT_SETTINGS,
  planSlots,
  withinCap,
  type SendJob,
  type Settings,
} from "@proofr/shared";
import { and, eq, inArray, sql } from "drizzle-orm";
import { deliver, latestEvent, resolveResume } from "./outreach";

const MAX_ATTEMPTS = 3; // the first try plus 2 retries
const BACKOFF_MS = 5 * 60_000;
const BATCH = 5;

export async function getSettings(): Promise<Settings> {
  const [r] = await getDb()
    .select()
    .from(sendingSettings)
    .where(eq(sendingSettings.userId, currentUser()));
  return r ? { ...DEFAULT_SETTINGS, ...r } : DEFAULT_SETTINGS;
}

export async function saveSettings(s: Settings): Promise<Settings> {
  const db = getDb();
  await db
    .insert(sendingSettings)
    .values({ userId: currentUser(), ...s })
    .onConflictDoUpdate({ target: sendingSettings.userId, set: s });
  return s;
}

const taken = async () =>
  (
    await getDb()
      .select({ at: sendJobs.scheduledAt })
      .from(sendJobs)
      .where(
        and(
          eq(sendJobs.userId, currentUser()),
          inArray(sendJobs.status, ["queued", "sending", "sent"]),
        ),
      )
  ).map((r) => r.at);

export async function listJobs(): Promise<SendJob[]> {
  const rows = await getDb()
    .select({ j: sendJobs, name: people.name, company: companies.name })
    .from(sendJobs)
    .innerJoin(people, eq(sendJobs.personId, people.id))
    .innerJoin(companies, eq(people.companyId, companies.id))
    .where(eq(sendJobs.userId, currentUser()))
    .orderBy(sendJobs.scheduledAt);
  return rows.map(({ j, name, company }) => ({
    id: j.id,
    personId: j.personId,
    name,
    company,
    subject: j.subject,
    scheduledAt: j.scheduledAt.toISOString(),
    status: j.status,
    attempts: j.attempts,
    lastError: j.lastError,
  }));
}

/** Copies each draft into a send job at the next free slot (or `at`, still checked against the cap). */
export async function schedule(draftIds: number[], at?: string): Promise<SendJob[]> {
  const db = getDb();
  const settings = await getSettings();
  const userId = currentUser();
  const rows = await db
    .select()
    .from(drafts)
    .where(and(inArray(drafts.id, draftIds), eq(drafts.userId, userId)));
  if (rows.length === 0) throw new Error("draft not found");
  const busy = await taken();

  let times: Date[];
  if (at) {
    const when = new Date(at);
    times = [];
    for (const _ of rows) {
      if (!withinCap(when, [...busy, ...times], settings))
        throw new Error("that day is already at the daily cap");
      times.push(when);
    }
  } else {
    times = planSlots({ now: new Date(), count: rows.length, settings, taken: busy });
  }
  const values = [];
  for (const [i, d] of rows.entries()) {
    const resume = await resolveResume(d.resumeId); // copied now, so the job never depends on the draft
    values.push({
      userId,
      draftId: d.id,
      personId: d.personId,
      subject: d.subject,
      body: d.body,
      resumePath: resume?.key ?? null,
      scheduledAt: times[i]!,
    });
  }
  await db.insert(sendJobs).values(values);
  return listJobs();
}

export async function cancelJob(id: number): Promise<boolean> {
  return (
    (
      await getDb()
        .update(sendJobs)
        .set({ status: "cancelled" })
        .where(
          and(
            eq(sendJobs.id, id),
            eq(sendJobs.userId, currentUser()),
            eq(sendJobs.status, "queued"),
          ),
        )
        .returning({ id: sendJobs.id })
    ).length > 0
  );
}

export async function cancelQueued(personId: number): Promise<void> {
  await getDb()
    .update(sendJobs)
    .set({ status: "cancelled", lastError: "cancelled: they replied" })
    .where(
      and(
        eq(sendJobs.userId, currentUser()),
        eq(sendJobs.personId, personId),
        eq(sendJobs.status, "queued"),
      ),
    );
}

/** Constant-time check of the shared secret. With no CRON_SECRET set, nobody can dispatch. */
export function authorised(given: string | undefined, secret = process.env.CRON_SECRET): boolean {
  if (!secret || !given) return false;
  const h = (v: string) => createHmac("sha256", "dispatch").update(v).digest();
  return timingSafeEqual(h(given), h(secret));
}

/**
 * Sends due jobs through `deliver`, the same SAFE_MODE-guarded path as a manual send. Jobs are claimed
 * with FOR UPDATE SKIP LOCKED so two dispatchers never send the same one.
 */
export async function dispatch(): Promise<{
  sent: number;
  failed: number;
  retried: number;
  cancelled: number;
}> {
  const db = getDb();
  const out = { sent: 0, failed: 0, retried: 0, cancelled: 0 };
  const claimed = await db.execute<typeof sendJobs.$inferSelect & { person_id: number }>(sql`
    update send_jobs set status = 'sending', attempts = attempts + 1
    where id in (
      select id from send_jobs where status = 'queued' and scheduled_at <= now()
      order by scheduled_at limit ${BATCH} for update skip locked
    )
    returning id, user_id, person_id, draft_id, subject, body, resume_path, attempts`);

  for (const job of claimed as unknown as {
    id: number;
    user_id: number;
    person_id: number;
    draft_id: number | null;
    subject: string;
    body: string;
    resume_path: string | null;
    attempts: number;
  }[]) {
    await runAs(job.user_id, async () => {
      const replied = (await latestEvent(job.person_id))?.status === "replied";
      if (replied) {
        await db
          .update(sendJobs)
          .set({ status: "cancelled", lastError: "cancelled: they replied" })
          .where(eq(sendJobs.id, job.id));
        out.cancelled++;
        return;
      }
      try {
        await deliver(job.person_id, { ...job, resumeKey: job.resume_path }, job.draft_id);
        await db
          .update(sendJobs)
          .set({ status: "sent", sentAt: new Date(), lastError: null })
          .where(eq(sendJobs.id, job.id));
        out.sent++;
      } catch (e) {
        const final = job.attempts >= MAX_ATTEMPTS;
        await db
          .update(sendJobs)
          .set({
            status: final ? "failed" : "queued",
            lastError: (e as Error).message,
            ...(final ? {} : { scheduledAt: new Date(Date.now() + job.attempts * BACKOFF_MS) }),
          })
          .where(eq(sendJobs.id, job.id));
        out[final ? "failed" : "retried"]++;
      }
    });
  }
  return out;
}
