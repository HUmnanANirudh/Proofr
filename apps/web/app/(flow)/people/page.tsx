import { PeopleTable } from "@/components/people-table";
import { getRanked } from "@/lib/clients";

export default async function PeoplePage() {
  const people = await getRanked();
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">People</h1>
        <p className="mt-1 text-sm text-muted">
          Ranked by how much of your background you share. Save your background first for better
          matches.
        </p>
      </div>
      {people.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted">
          No people in the database yet.
        </p>
      ) : (
        <PeopleTable people={people} />
      )}
    </section>
  );
}
