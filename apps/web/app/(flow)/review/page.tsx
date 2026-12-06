import { ReviewWorkspace } from "@/components/review-workspace";
import { getPeople } from "@/lib/clients";

export default async function ReviewPage() {
  const people = await getPeople();
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Review drafts</h1>
        <p className="mt-1 text-sm text-muted">Edit each email before anything is sent. In safe mode it only ever goes to your test address.</p>
      </div>
      {people.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted">Pick people first, then their drafts show up here.</p>
      ) : (
        <ReviewWorkspace people={people} />
      )}
    </section>
  );
}
