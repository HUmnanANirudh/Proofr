import type { SendJob } from "@coldmail/shared";
import { ApiButton } from "@/components/shared/api-button";
import { Chip, EmptyState } from "@/components/ui/page";

export function QueueList({ jobs, timezone }: { jobs: SendJob[]; timezone: string }) {
  if (jobs.length === 0)
    return (
      <EmptyState title="Nothing scheduled" href="/review" cta="Go to your drafts">
        Open a draft and choose Schedule this, or Schedule all.
      </EmptyState>
    );
  const when = (iso: string) =>
    new Date(iso).toLocaleString("en-IN", {
      timeZone: timezone,
      dateStyle: "medium",
      timeStyle: "short",
    });
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-surface text-sm">
      {jobs.map((j) => (
        <li key={j.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              {j.name} <span className="font-normal text-muted">· {j.company}</span>
            </p>
            <p className="truncate text-xs text-muted">{j.lastError ?? j.subject}</p>
          </div>
          <time className="tabular text-xs text-muted" dateTime={j.scheduledAt}>
            {when(j.scheduledAt)}
          </time>
          <Chip tone={j.status === "sent" ? "accent" : "neutral"}>{j.status}</Chip>
          {j.status === "queued" && (
            <ApiButton
              size="sm"
              variant="ghost"
              method="DELETE"
              path={`/outreach/outreach/schedule/${j.id}`}
            >
              Cancel
            </ApiButton>
          )}
        </li>
      ))}
    </ul>
  );
}
