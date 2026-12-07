"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/field";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";

const JobSchema = z.object({
  status: z.enum(["queued", "running", "done", "failed"]),
  progress: z.number(),
  stats: z.record(z.unknown()),
  log: z.array(z.string()),
});
type Job = z.infer<typeof JobSchema>;
type Kind = "crawl" | "verify";

/** Starts scraper jobs and polls `/jobs/:id` every 2 s. */
export function JobsPanel() {
  const [domains, setDomains] = useState("");
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [id, setId] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    if (id === null) return;
    const poll = async () => {
      try {
        const j = JobSchema.parse(await api(`/admin/scraper/jobs/${id}`));
        setJob(j);
        if (j.status === "done" || j.status === "failed") clearInterval(timer.current);
      } catch (e) {
        setError((e as Error).message);
        clearInterval(timer.current);
      }
    };
    void poll();
    timer.current = setInterval(poll, 2000);
    return () => clearInterval(timer.current);
  }, [id]);

  const start = async (type: Kind, people = false) => {
    setError("");
    setJob(null);
    try {
      const list = domains.split(/[\s,]+/).filter(Boolean);
      const { jobId } = z
        .object({ jobId: z.number() })
        .parse(
          await api(
            "/admin/scraper/jobs",
            jsonInit("POST", { type, domains: type === "crawl" ? list : [], people }),
          ),
        );
      setId(jobId);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const fill = async () => {
    const data = z
      .object({ rows: z.array(z.object({ domain: z.string().nullable() })) })
      .parse(await api("/admin/data/companies?page=0"));
    setDomains(
      data.rows
        .flatMap((r) => (r.domain ? [r.domain] : []))
        .slice(0, 25)
        .join("\n"),
    );
  };

  const running = job?.status === "queued" || job?.status === "running";
  return (
    <section aria-label="Scraper jobs" className="space-y-4">
      <h2 className="text-lg font-semibold">Scraper jobs</h2>
      <Field
        label="Domains to crawl"
        hint="One per line. Pages are fetched only if robots.txt allows, one request a second."
      >
        <Textarea
          rows={5}
          value={domains}
          onChange={(e) => setDomains(e.target.value)}
          placeholder="example.in"
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void fill()}>
          Use company domains
        </Button>
        <Button disabled={running || !domains.trim()} onClick={() => void start("crawl")}>
          Crawl
        </Button>
        <Button variant="outline" disabled={running} onClick={() => void start("verify")}>
          Verify addresses
        </Button>
        <Button variant="outline" disabled={running} onClick={() => void start("verify", true)}>
          Verify all founders
        </Button>
      </div>
      {error && <Notice ok={false}>{error}</Notice>}
      {job && (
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
      )}
    </section>
  );
}
