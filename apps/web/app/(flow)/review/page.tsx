import Link from "next/link";
import { ReviewWorkspace } from "@/components/review-workspace";
import { getDrafts, getPeople } from "@/lib/clients";

export default async function ReviewPage() {
  const [people, drafts] = await Promise.all([getPeople(), getDrafts()]);
  const withDrafts = people.filter((p) => drafts.some((d) => d.personId === p.id));
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Review drafts</h1>
        <p className="mt-1 text-sm text-muted">
          Edit each email before anything is sent. In safe mode it only ever goes to your test
          address.
        </p>
      </div>
      {withDrafts.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted">
          No drafts yet.{" "}
          <Link href="/people" className="underline">
            Pick people
          </Link>{" "}
          and choose Draft emails.
        </p>
      ) : (
        <ReviewWorkspace people={withDrafts} drafts={drafts} />
      )}
    </section>
  );
}
