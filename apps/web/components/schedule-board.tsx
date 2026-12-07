"use client";

import { useState } from "react";
import { SendJobSchema, SettingsSchema, type SendJob, type Settings } from "@coldmail/shared";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Chip, EmptyState, Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const Jobs = z.array(SendJobSchema);

export function ScheduleBoard({
  initialJobs,
  initialSettings,
}: {
  initialJobs: SendJob[];
  initialSettings: Settings;
}) {
  const [jobs, setJobs] = useState(initialJobs);
  const [s, setS] = useState(initialSettings);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<string>) => {
    setBusy(true);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await fn() });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  };
  const refresh = async () => setJobs(Jobs.parse(await api("/outreach/outreach/schedule")));

  const saveSettings = () =>
    run(async () => {
      setS(SettingsSchema.parse(await api("/outreach/outreach/settings", jsonInit("PUT", s))));
      return "Sending settings saved.";
    });
  const sendDue = () =>
    run(async () => {
      const r = await api<{ sent: number; failed: number; retried: number; cancelled: number }>(
        "/dispatch",
        jsonInit("POST"),
      );
      await refresh();
      return `Sent ${r.sent}, retrying ${r.retried}, failed ${r.failed}, cancelled ${r.cancelled}.`;
    });
  const cancel = (id: number) =>
    run(async () => {
      await api(`/outreach/outreach/schedule/${id}`, jsonInit("DELETE"));
      await refresh();
      return "Cancelled.";
    });

  const toggleDay = (d: number) =>
    setS({
      ...s,
      days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d].sort(),
    });
  const num = (k: "dailyCap" | "minGapS" | "maxGapS") => ({
    type: "number",
    value: s[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setS({ ...s, [k]: Number(e.target.value) }),
  });
  const when = (iso: string) =>
    new Date(iso).toLocaleString("en-IN", {
      timeZone: s.timezone,
      dateStyle: "medium",
      timeStyle: "short",
    });

  return (
    <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Sending settings</h2>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Send on</legend>
          <div className="flex flex-wrap gap-1.5">
            {DAYS.map((name, d) => (
              <button
                key={name}
                type="button"
                aria-pressed={s.days.includes(d)}
                onClick={() => toggleDay(d)}
                className={`h-8 rounded-lg border px-3 text-sm ${s.days.includes(d) ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface"}`}
              >
                {name}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Window opens">
            <Input
              type="time"
              value={s.windowStart}
              onChange={(e) => setS({ ...s, windowStart: e.target.value })}
            />
          </Field>
          <Field label="Window closes">
            <Input
              type="time"
              value={s.windowEnd}
              onChange={(e) => setS({ ...s, windowEnd: e.target.value })}
            />
          </Field>
          <Field label="Emails per day" hint="10 while a new inbox warms up">
            <Input min={1} max={100} {...num("dailyCap")} />
          </Field>
          <Field label="Timezone">
            <Input value={s.timezone} onChange={(e) => setS({ ...s, timezone: e.target.value })} />
          </Field>
          <Field label="Min gap (seconds)">
            <Input min={0} {...num("minGapS")} />
          </Field>
          <Field label="Max gap (seconds)">
            <Input min={0} {...num("maxGapS")} />
          </Field>
        </div>
        <Button variant="outline" disabled={busy} onClick={saveSettings}>
          Save settings
        </Button>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Queue</h2>
          <Button disabled={busy} onClick={sendDue}>
            Send due now
          </Button>
        </div>
        {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
        {jobs.length === 0 ? (
          <EmptyState title="Nothing scheduled" href="/review" cta="Go to your drafts">
            Open a draft and choose Schedule this, or Schedule all.
          </EmptyState>
        ) : (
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
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => cancel(j.id)}>
                    Cancel
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted">
          Run <code>pnpm dispatch:watch</code> to send due emails automatically every 30 seconds.
        </p>
      </section>
    </div>
  );
}
