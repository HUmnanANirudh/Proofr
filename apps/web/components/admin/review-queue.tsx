"use client";

import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Chip, EmptyState, Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";

type Row = {
  id: number;
  companyDomain: string;
  personName: string | null;
  title: string | null;
  email: string | null;
  emailStatus: string | null;
  confidence: number;
  sourceUrl: string;
};
const Outcome = z.object({
  approved: z.number(),
  rejected: z.number(),
  skipped: z.array(z.string()),
});

export function ReviewQueue({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState(initial);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const act = async (ids: number[], action: "approve" | "reject") => {
    if (ids.length === 0) return;
    setBusy(true);
    setMsg(null);
    try {
      const out = Outcome.parse(await api("/admin/review", jsonInit("POST", { ids, action })));
      const refreshed = (await api("/admin/review")) as Row[];
      setRows(refreshed);
      setPicked(new Set());
      setMsg({
        ok: out.skipped.length === 0,
        text: `${action === "approve" ? `Approved ${out.approved}` : `Rejected ${out.rejected}`}.${out.skipped.length ? ` Skipped: ${out.skipped.join("; ")}` : ""}`,
      });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  };
  const toggle = (id: number) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  if (rows.length === 0 && !msg)
    return (
      <EmptyState title="Nothing to review" href="/admin" cta="Start a scrape">
        Run a crawl and a verify job, and the results show up here.
      </EmptyState>
    );
  const ids = [...picked];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={busy || ids.length === 0} onClick={() => act(ids, "approve")}>
          Approve {ids.length || ""}
        </Button>
        <Button
          variant="outline"
          disabled={busy || ids.length === 0}
          onClick={() => act(ids, "reject")}
        >
          Reject {ids.length || ""}
        </Button>
        <Button variant="ghost" onClick={() => setPicked(new Set(rows.map((r) => r.id)))}>
          Select all
        </Button>
      </div>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
      <ul className="divide-y divide-border rounded-xl border border-border bg-surface text-sm">
        {rows.map((r) => (
          <li key={r.id} className="flex items-start gap-3 px-4 py-3">
            <input
              type="checkbox"
              className="mt-1"
              aria-label={`Select ${r.personName ?? r.email}`}
              checked={picked.has(r.id)}
              onChange={() => toggle(r.id)}
            />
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
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => act([r.id], "approve")}
            >
              Approve
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => act([r.id], "reject")}>
              Reject
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
