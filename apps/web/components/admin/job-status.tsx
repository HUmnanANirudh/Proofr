import { z } from "zod";

export const JobStatusSchema = z.object({
  status: z.enum(["queued", "running", "done", "failed"]),
  progress: z.number(),
  stats: z.record(z.unknown()),
  log: z.array(z.string()),
});
export type Job = z.infer<typeof JobStatusSchema>;

export function JobStatus({ job }: { job: Job }) {
  return (
    <div className="space-y-2 rounded-xl border border-border bg-surface p-4 text-sm">
      <div className="flex items-center gap-3">
        <span className="font-medium">{job.status}</span>
        <progress className="h-2 flex-1" max={100} value={job.progress} aria-label="Progress" />
        <span className="tabular">{job.progress}%</span>
      </div>
      {Object.keys(job.stats).length > 0 && (
        <p className="text-muted">
          {Object.entries(job.stats)
            .map(([k, v]) => `${k}: ${String(v)}`)
            .join(" · ")}
        </p>
      )}
      <pre className="max-h-56 overflow-auto rounded-lg bg-foreground/5 p-3 text-xs">
        {job.log.slice(-40).join("\n") || "No log yet."}
      </pre>
    </div>
  );
}
