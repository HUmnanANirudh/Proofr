import { companies, createDb, drafts, emails, outreachEvents, people } from "@coldmail/db";
import { STATUSES, type BoardCard, type SendResult, type Status } from "@coldmail/shared";
import { desc, eq } from "drizzle-orm";
import { sendMail } from "./mail";
import { isSafeMode, resolveRecipient } from "./safe";

let cached: ReturnType<typeof createDb>["db"] | undefined;
const getDb = () => (cached ??= createDb().db); // lazy: importing the app never needs DATABASE_URL

export async function sendDraft(draftId: number): Promise<SendResult | null> {
  const db = getDb();
  const [row] = await db
    .select({ d: drafts, p: people })
    .from(drafts)
    .innerJoin(people, eq(drafts.personId, people.id))
    .where(eq(drafts.id, draftId));
  if (!row) return null;
  const [best] = await db
    .select({ address: emails.address })
    .from(emails)
    .where(eq(emails.personId, row.p.id))
    .orderBy(desc(emails.confidence))
    .limit(1);

  const safeMode = isSafeMode();
  const to = resolveRecipient({
    safeMode,
    testRecipient: process.env.TEST_RECIPIENT || undefined,
    founderAddress: best?.address,
  });
  const banner = safeMode ? `[SAFE MODE: this would have gone to ${row.p.name}]\n\n` : "";
  const { previewUrl } = await sendMail({ to, subject: row.d.subject, text: banner + row.d.body });

  const prev = await latestEvent(row.p.id);
  await db.insert(outreachEvents).values({
    personId: row.p.id,
    draftId,
    type: "send",
    status: "sent",
    note: prev?.note ?? null,
    followUpAt: prev?.followUpAt ?? null,
  });
  return { status: "sent", deliveredTo: to, safeMode, ...(previewUrl && { previewUrl }) };
}

const latestEvent = async (personId: number) =>
  (
    await getDb()
      .select()
      .from(outreachEvents)
      .where(eq(outreachEvents.personId, personId))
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
  const rows = await db
    .select({ p: people, company: companies.name })
    .from(drafts)
    .innerJoin(people, eq(drafts.personId, people.id))
    .innerJoin(companies, eq(people.companyId, companies.id));
  const events = await db.select().from(outreachEvents).orderBy(desc(outreachEvents.id));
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
  const prev = await latestEvent(personId);
  const [e] = await db
    .insert(outreachEvents)
    .values({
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
