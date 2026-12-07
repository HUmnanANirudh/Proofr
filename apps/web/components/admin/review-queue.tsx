import type { scrapeResults } from "@coldmail/db";
import { ReviewBar, ReviewProvider, RowActions } from "@/components/admin/review-actions";
import { SelectBox } from "@/components/shared/selection";
import { Chip, EmptyState } from "@/components/ui/page";

type Row = typeof scrapeResults.$inferSelect;

export function ReviewQueue({ rows }: { rows: Row[] }) {
  if (rows.length === 0)
    return (
      <EmptyState title="Nothing to review" href="/admin" cta="Start a scrape">
        Run a crawl and a verify job, and the results show up here.
      </EmptyState>
    );
  return (
    <ReviewProvider>
      <div className="space-y-4">
        <ReviewBar allIds={rows.map((r) => r.id)} />
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface text-sm">
          {rows.map((r) => (
            <li key={r.id} className="flex items-start gap-3 px-4 py-3">
              <SelectBox id={r.id} label={`Select ${r.personName ?? r.email}`} />
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {r.personName ?? "Published address"}
                  {r.title && <span className="font-normal text-muted"> · {r.title}</span>}
                  <span className="font-normal text-muted"> · {r.companyDomain}</span>
                </p>
                {r.email && (
                  <p className="text-muted">
                    {r.email}{" "}
                    {r.emailStatus && (
                      <Chip>
                        {r.emailStatus} {r.confidence}
                      </Chip>
                    )}
                  </p>
                )}
                <a
                  href={r.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate text-xs text-primary hover:underline"
                >
                  {r.sourceUrl}
                </a>
              </div>
              <RowActions id={r.id} />
            </li>
          ))}
        </ul>
      </div>
    </ReviewProvider>
  );
}
