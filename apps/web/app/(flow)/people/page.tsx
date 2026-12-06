import { PeopleTable } from "@/components/people-table";
import { getPeople } from "@/lib/clients";

export default async function PeoplePage() {
  const people = await getPeople();
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">People</h1>
        <p className="mt-1 text-sm text-muted">Founders and their companies. Connections and scores appear once ranking is built.</p>
      </div>
      {people.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted">No people in the database yet.</p>
      ) : (
        <PeopleTable people={people} />
      )}
    </section>
  );
}
