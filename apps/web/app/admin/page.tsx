import { JobsPanel } from "@/components/admin/jobs-panel";
import { StatTable, StatTile } from "@/components/admin/stats";
import { PageHeader } from "@/components/ui/page";
import { stats } from "@/lib/admin/queries";

export default async function AdminHome() {
  const s = await stats();
  return (
    <>
      <PageHeader title="Data operations">
        Start a scrape, watch it run, then approve what it found before users ever see it.
      </PageHeader>
      <section aria-label="Stats" className="mb-8 space-y-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <StatTile label="Companies" value={s.companies} />
          <StatTile label="Founders" value={s.people} />
          <StatTile label="Emails" value={s.emails} />
          <StatTile label="Verified" value={`${s.verifiedPct}%`} />
          <StatTile label="Awaiting review" value={s.pendingReview} />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <StatTable
            title="Email status"
            head={["Status", "Emails"]}
            rows={s.byStatus.map((r) => [r.key, r.n])}
          />
          <StatTable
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
