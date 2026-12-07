import { JobsPanel } from "@/components/admin/jobs-panel";
import { StatTable } from "@/components/admin/stats";
import { PageHeader } from "@/components/ui/page";
import { stats } from "@/lib/admin/queries";

export default async function AdminHome() {
  const s = await stats();
  return (
    <>
      <PageHeader title="Data operations" />
      <section aria-label="Stats" className="mb-8 space-y-4">
        <p className="text-lg">
          {s.companies} companies, {s.people} founders and {s.emails} emails, {s.verifiedPct}%
          verified.{" "}
          {s.pendingReview > 0 && (
            <span className="font-semibold">{s.pendingReview} awaiting review.</span>
          )}
        </p>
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
