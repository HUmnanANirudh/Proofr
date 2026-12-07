import { JobsPanel } from "@/components/admin/jobs-panel";
import { PageHeader } from "@/components/ui/page";
import { stats } from "@/lib/admin/queries";

export default async function AdminHome() {
  const s = await stats();
  const tile = (label: string, value: string | number) => (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="tabular text-2xl font-semibold">{value}</p>
    </div>
  );
  return (
    <>
      <PageHeader title="Data operations">
        Start a scrape, watch it run, then approve what it found before users ever see it.
      </PageHeader>
      <section aria-label="Stats" className="mb-8 space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {tile("Companies", s.companies)}
          {tile("Founders", s.people)}
          {tile("Emails", s.emails)}
          {tile("Verified", `${s.verifiedPct}%`)}
          {tile("Awaiting review", s.pendingReview)}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Table
            title="Email status"
            head={["Status", "Emails"]}
            rows={s.byStatus.map((r) => [r.key, r.n])}
          />
          <Table
            title="By mail provider"
            head={["Provider", "Emails", "Valid"]}
            rows={s.byProvider.map((r) => [r.key, r.n, r.valid])}
          />
        </div>
      </section>
      <JobsPanel />
    </>
  );
}

function Table({
  title,
  head,
  rows,
}: {
  title: string;
  head: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface text-sm">
      <h3 className="border-b border-border px-4 py-2 font-semibold">{title}</h3>
      {rows.length === 0 ? (
        <p className="px-4 py-3 text-muted">Nothing yet.</p>
      ) : (
        <table className="w-full">
          <thead className="text-left text-xs text-muted">
            <tr>
              {head.map((h) => (
                <th key={h} className="px-4 py-1.5 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]} className="border-t border-border">
                {r.map((c, i) => (
                  <td key={i} className="tabular px-4 py-1.5">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
