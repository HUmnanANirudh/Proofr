import Link from "next/link";
import { TrackerBoard } from "@/components/tracker-board";
import { getBoard } from "@/lib/clients";

export default async function TrackerPage() {
  const cards = await getBoard();
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Outreach tracker</h1>
        <p className="mt-1 text-sm text-muted">
          Move each conversation from drafted to closed. Everyone with a draft appears here.
        </p>
      </div>
      {cards.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted">
          Nothing to track yet.{" "}
          <Link href="/people" className="underline">
            Draft some emails
          </Link>{" "}
          first.
        </p>
      ) : (
        <TrackerBoard initial={cards} />
      )}
    </section>
  );
}
