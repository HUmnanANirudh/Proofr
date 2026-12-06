import { TrackerBoard } from "@/components/tracker-board";
import { getPeople } from "@/lib/clients";

export default async function TrackerPage() {
  const people = await getPeople();
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Outreach tracker</h1>
        <p className="mt-1 text-sm text-muted">Move each conversation from drafted to closed. Changes aren&apos;t saved yet.</p>
      </div>
      <TrackerBoard people={people} />
    </section>
  );
}
