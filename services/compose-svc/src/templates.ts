import { currentUser, getDb, templates } from "@proofr/db";
import type { Template } from "@proofr/shared";
import { and, desc, eq } from "drizzle-orm";

const pick = (r: typeof templates.$inferSelect): Template => ({
  id: r.id,
  name: r.name,
  subject: r.subject,
  body: r.body,
});

export async function listTemplates(): Promise<Template[]> {
  return (
    await getDb()
      .select()
      .from(templates)
      .where(eq(templates.userId, currentUser()))
      .orderBy(desc(templates.id))
  ).map(pick);
}

export async function addTemplate(t: Omit<Template, "id">): Promise<Template> {
  const [r] = await getDb()
    .insert(templates)
    .values({ ...t, userId: currentUser() })
    .returning();
  return pick(r!);
}

export async function deleteTemplate(id: number): Promise<boolean> {
  return (
    (
      await getDb()
        .delete(templates)
        .where(and(eq(templates.id, id), eq(templates.userId, currentUser())))
        .returning()
    ).length > 0
  );
}
