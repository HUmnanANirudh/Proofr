import { createDb, templates } from "@coldmail/db";
import type { Template } from "@coldmail/shared";
import { desc, eq } from "drizzle-orm";

let cached: ReturnType<typeof createDb>["db"] | undefined;
const getDb = () => (cached ??= createDb().db);
const pick = (r: typeof templates.$inferSelect): Template => ({
  id: r.id,
  name: r.name,
  subject: r.subject,
  body: r.body,
});

export async function listTemplates(): Promise<Template[]> {
  return (await getDb().select().from(templates).orderBy(desc(templates.id))).map(pick);
}

export async function addTemplate(t: Omit<Template, "id">): Promise<Template> {
  const [r] = await getDb().insert(templates).values(t).returning();
  return pick(r!);
}

export async function deleteTemplate(id: number): Promise<boolean> {
  return (await getDb().delete(templates).where(eq(templates.id, id)).returning()).length > 0;
}
