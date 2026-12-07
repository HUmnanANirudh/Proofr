"use client";

import { useState } from "react";
import { SettingsSchema, type Settings } from "@coldmail/shared";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAction } from "@/lib/use-action";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
type NumberKey = "dailyCap" | "minGapS" | "maxGapS";

export function SettingsForm({ initial }: { initial: Settings }) {
  const [s, setS] = useState(initial);
  const { busy, msg, run } = useAction();
  const save = () =>
    run(async () => {
      setS(SettingsSchema.parse(await api("/outreach/outreach/settings", jsonInit("PUT", s))));
      return "Sending settings saved.";
    });
  const toggleDay = (d: number) =>
    setS({
      ...s,
      days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d].sort(),
    });
  const num = (k: NumberKey) => ({
    type: "number",
    value: s[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setS({ ...s, [k]: Number(e.target.value) }),
  });

  return (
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
              className={cn(
                "h-8 rounded-lg border px-3 text-sm",
                s.days.includes(d)
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-border bg-surface",
              )}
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
      <Button variant="outline" disabled={busy} onClick={save}>
        Save settings
      </Button>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
    </section>
  );
}
