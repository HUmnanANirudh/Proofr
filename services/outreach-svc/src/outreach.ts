import { companies, currentUser, drafts, getDb, emails, outreachEvents, people } from "@proofr/db";
import { STATUSES, type BoardCard, type SendResult, type Status } from "@proofr/shared";
import { and, desc, eq } from "drizzle-orm";
import { createResumes } from "@proofr/storage";
import { sendMail } from "./mail";
import { cancelQueued } from "./scheduler";
import { isSafeMode, resolveRecipient } from "./safe";

const resumes = createResumes();
export const resolveResume = (choice: string | null) => resumes.resolve(currentUser(), choice);

/** The one send path: SAFE_MODE resolution, mail, and the tracker event. Manual and scheduled sends both use it. */
export async function deliver(
  personId: number,
  msg: { subject: string; body: string; resumeKey?: string | null },
  draftId: number | null,
): Promise<SendResult> {
  const db = getDb();
  const [best] = await db
    .select({ address: emails.address })
    .from(emails)
    .where(eq(emails.personId, personId))
    .orderBy(desc(emails.confidence))
    .limit(1);
  const [p] = await db.select({ name: people.name }).from(people).where(eq(people.id, personId));

  const safeMode = isSafeMode();
  const to = resolveRecipient({
    safeMode,
    testRecipient: process.env.TEST_RECIPIENT || undefined,
    founderAddress: best?.address,
  });
  const banner = safeMode
    ? `[SAFE MODE: this would have gone to ${p?.name ?? "a founder"}]\n\n`
    : "";
  const pdf = msg.resumeKey ? await resumes.read(msg.resumeKey) : null;
  if (msg.resumeKey && !pdf) throw new Error("The resume file is missing. Upload it again.");
  const { previewUrl } = await sendMail({
    to,
    subject: msg.subject,
    text: banner + msg.body,
    ...(pdf && { attachments: [{ filename: "Resume.pdf", content: pdf }] }),
  });

  const prev = await latestEvent(personId);
  await db.insert(outreachEvents).values({
    userId: currentUser(),
    personId,
    draftId,
    type: "send",
    status: "sent",
    note: prev?.note ?? null,
    followUpAt: prev?.followUpAt ?? null,
  });
  return { status: "sent", deliveredTo: to, safeMode, ...(previewUrl && { previewUrl }) };
}

export async function sendDraft(draftId: number): Promise<SendResult | null> {
  const [d] = await getDb()
    .select()
    .from(drafts)
    .where(and(eq(drafts.id, draftId), eq(drafts.userId, currentUser())));
  if (!d) return null;
  const r = await resumes.resolve(currentUser(), d.resumeId);
  return deliver(d.personId, { ...d, resumeKey: r?.key }, d.id);
}

export const latestEvent = async (personId: number) =>
  (
    await getDb()
      .select()
      .from(outreachEvents)
      .where(and(eq(outreachEvents.personId, personId), eq(outreachEvents.userId, currentUser())))
      .orderBy(desc(outreachEvents.id))
      .limit(1)
  )[0];

const card = (
  p: { id: number; name: string },
  company: string,
  e?: typeof outreachEvents.$inferSelect,
): BoardCard => ({
  personId: p.id,
  name: p.name,
  company,
  status: (STATUSES as readonly string[]).includes(e?.status ?? "")
    ? (e!.status as Status)
    : "drafted",
  note: e?.note ?? null,
  followUpAt: e?.followUpAt?.toISOString() ?? null,
});

export async function board(): Promise<Record<Status, BoardCard[]>> {
  const db = getDb();
  const userId = currentUser();
  const rows = await db
    .select({ p: people, company: companies.name })
    .from(drafts)
    .innerJoin(people, eq(drafts.personId, people.id))
    .innerJoin(companies, eq(people.companyId, companies.id))
    .where(eq(drafts.userId, userId));
  const events = await db
    .select()
    .from(outreachEvents)
    .where(eq(outreachEvents.userId, userId))
    .orderBy(desc(outreachEvents.id));
  const out = Object.fromEntries(STATUSES.map((s) => [s, [] as BoardCard[]])) as Record<
    Status,
    BoardCard[]
  >;
  for (const r of rows) {
    const c = card(
      r.p,
      r.company,
      events.find((e) => e.personId === r.p.id),
    ); // newest first
    out[c.status].push(c);
  }
  return out;
}

export async function patchCard(
  personId: number,
  patch: { status?: Status; note?: string | null; followUpAt?: string | null },
): Promise<BoardCard | null> {
  const db = getDb();
  const [row] = await db
    .select({ p: people, company: companies.name })
    .from(people)
    .innerJoin(companies, eq(people.companyId, companies.id))
    .where(eq(people.id, personId));
  if (!row) return null;
  if (patch.status === "replied") await cancelQueued(personId); // a reply ends the follow-ups
  const prev = await latestEvent(personId);
  const [e] = await db
    .insert(outreachEvents)
    .values({
      userId: currentUser(),
      personId,
      type: patch.status ? "status" : "update",
      status: patch.status ?? prev?.status ?? "drafted",
      note: patch.note === undefined ? (prev?.note ?? null) : patch.note,
      followUpAt:
        patch.followUpAt === undefined
          ? (prev?.followUpAt ?? null)
          : patch.followUpAt
            ? new Date(patch.followUpAt)
            : null,
    })
    .returning();
  return card(row.p, row.company, e);
}
