import { companies, drafts, getDb, people, userProfile } from "@coldmail/db";
import { scoreCandidate, UserProfileSchema, type Draft, type Tone } from "@coldmail/shared";
import { eq } from "drizzle-orm";
import { templateDraft } from "./template";

const toDraft = (r: typeof drafts.$inferSelect): Draft => ({
  id: r.id,
  personId: r.personId,
  subject: r.subject,
  body: r.body,
  factsUsed: r.factsUsed,
  tone: r.tone,
  edited: r.edited,
  resumeId: r.resumeId,
});

export async function composeDraft(personId: number, tone: Tone): Promise<Draft | null> {
  const db = getDb();
  const [row] = await db
    .select({ p: people, c: companies })
    .from(people)
    .innerJoin(companies, eq(people.companyId, companies.id))
    .where(eq(people.id, personId));
  if (!row) return null;
  const [saved] = await db.select().from(userProfile).limit(1);
  const profile = UserProfileSchema.parse(saved?.data ?? {});

  const { reasons } = scoreCandidate(profile, { ...row.p, company: row.c });
  // Shared facts only: signals that describe both of you, never the hiring/title ones.
  const shared = reasons.filter((r) =>
    ["college", "employer", "city", "sector", "skills"].includes(r.kind),
  );
  const facts = shared.flatMap((r) => (r.fact ? [r.fact] : []));
  // The chips show exactly what the email says, so what you see is what the founder reads.
  const factsUsed = [...facts, ...(row.c.oneLiner ? [`${row.c.name}: ${row.c.oneLiner}`] : [])];
  const input = {
    firstName: row.p.name.split(" ")[0] ?? row.p.name,
    company: row.c.name,
    oneLiner: row.c.oneLiner,
    me: profile.name || "a student",
    role: profile.targetRoles[0],
    facts,
    tag: shared.find((r) => r.tag)?.tag,
  };

  const out = templateDraft(input, tone);

  const values = { personId, subject: out.subject, body: out.body, factsUsed, tone, edited: false };
  const [existing] = await db
    .select({ id: drafts.id })
    .from(drafts)
    .where(eq(drafts.personId, personId))
    .limit(1);
  // A first email carries no attachment unless the user picks one (the draft offers to send a CV instead).
  const [saved2] = existing
    ? await db
        .update(drafts)
        .set({ ...values, createdAt: new Date() })
        .where(eq(drafts.id, existing.id))
        .returning()
    : await db
        .insert(drafts)
        .values({ ...values, resumeId: "none" })
        .returning();
  return saved2 ? toDraft(saved2) : null;
}

export async function listDrafts(): Promise<Draft[]> {
  return (await getDb().select().from(drafts)).map(toDraft);
}

export async function updateDraft(
  id: number,
  subject: string,
  body: string,
  resumeId?: string | null,
): Promise<Draft | null> {
  const [r] = await getDb()
    .update(drafts)
    .set({ subject, body, edited: true, ...(resumeId !== undefined && { resumeId }) })
    .where(eq(drafts.id, id))
    .returning();
  return r ? toDraft(r) : null;
}
