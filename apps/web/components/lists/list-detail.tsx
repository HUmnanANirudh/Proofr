import type { ListDetail } from "@coldmail/shared";
import { EmailBadge } from "@/components/shared/email-badge";
import { ApiButton } from "@/components/shared/api-button";
import { EmptyState } from "@/components/ui/page";

const MAX_BATCH = 20;

export function ListDetailView({ detail }: { detail: ListDetail }) {
  if (detail.members.length === 0)
    return (
      <section className="space-y-4">
        <EmptyState title="This list is empty" href="/explore" cta="Add founders">
          Add founders from the Explore page.
        </EmptyState>
        <DeleteList id={detail.id} />
      </section>
    );
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">{detail.name}</h2>
        <ApiButton
          path="/compose/compose/batch"
          body={{ personIds: detail.members.slice(0, MAX_BATCH).map((m) => m.id) }}
          then="/review"
          pending="Writing…"
        >
          Draft emails for this list
        </ApiButton>
        <DeleteList id={detail.id} />
      </div>
      {detail.members.length > MAX_BATCH && (
        <p className="text-xs text-muted">
          Drafts are written for the first {MAX_BATCH} founders at a time.
        </p>
      )}
      <ul className="divide-y divide-border rounded-xl border border-border bg-surface text-sm">
        {detail.members.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {m.name} <span className="font-normal text-muted">· {m.company.name}</span>
              </p>
              <p className="text-muted">{m.address ?? "No address found yet"}</p>
            </div>
            <EmailBadge status={m.email?.status} />
            <ApiButton
              size="sm"
              variant="ghost"
              method="DELETE"
              path={`/match/lists/${detail.id}/members/${m.id}`}
            >
              Remove
            </ApiButton>
          </li>
        ))}
      </ul>
    </section>
  );
}

const DeleteList = ({ id }: { id: number }) => (
  <ApiButton variant="ghost" method="DELETE" path={`/match/lists/${id}`} then="/lists">
    Delete list
  </ApiButton>
);
