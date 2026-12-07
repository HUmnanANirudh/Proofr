import { currentUser, emails, getDb, listMembers, lists } from "@proofr/db";
import type { List, ListDetail } from "@proofr/shared";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { listPeople } from "./people";

export async function allLists(): Promise<List[]> {
  const rows = await getDb()
    .select({ id: lists.id, name: lists.name, count: count(listMembers.personId) })
    .from(lists)
    .leftJoin(listMembers, eq(listMembers.listId, lists.id))
    .where(eq(lists.userId, currentUser()))
    .groupBy(lists.id)
    .orderBy(lists.id);
  return rows;
}

export async function createList(name: string): Promise<List> {
  const [r] = await getDb().insert(lists).values({ userId: currentUser(), name }).returning();
  return { id: r!.id, name: r!.name, count: 0 };
}

export async function deleteList(id: number): Promise<boolean> {
  return (
    (
      await getDb()
        .delete(lists)
        .where(and(eq(lists.id, id), eq(lists.userId, currentUser())))
        .returning()
    ).length > 0
  );
}

export async function addMembers(listId: number, personIds: number[]): Promise<boolean> {
  const db = getDb();
  const [l] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(and(eq(lists.id, listId), eq(lists.userId, currentUser())));
  if (!l) return false;
  await db
    .insert(listMembers)
    .values(personIds.map((personId) => ({ listId, personId })))
    .onConflictDoNothing();
  return true;
}

export async function removeMember(listId: number, personId: number): Promise<boolean> {
  const db = getDb();
  const [l] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(and(eq(lists.id, listId), eq(lists.userId, currentUser())));
  if (!l) return false;
  return (
    (
      await db
        .delete(listMembers)
        .where(and(eq(listMembers.listId, listId), eq(listMembers.personId, personId)))
        .returning()
    ).length > 0
  );
}

/** Members with their address: it is revealed once a founder is on one of your lists. */
export async function listDetail(id: number): Promise<ListDetail | null> {
  const db = getDb();
  const [l] = await db
    .select()
    .from(lists)
    .where(and(eq(lists.id, id), eq(lists.userId, currentUser())));
  if (!l) return null;
  const ids = (
    await db.select({ p: listMembers.personId }).from(listMembers).where(eq(listMembers.listId, id))
  ).map((r) => r.p);
  if (ids.length === 0) return { id: l.id, name: l.name, members: [] };
  const best = await db
    .select({ personId: emails.personId, address: emails.address })
    .from(emails)
    .where(inArray(emails.personId, ids))
    .orderBy(desc(emails.confidence));
  const address = new Map<number, string>();
  for (const e of best) if (!address.has(e.personId)) address.set(e.personId, e.address);
  const people = (await listPeople()).filter((p) => ids.includes(p.id));
  return {
    id: l.id,
    name: l.name,
    members: people.map((p) => ({ ...p, address: address.get(p.id) ?? null })),
  };
}
