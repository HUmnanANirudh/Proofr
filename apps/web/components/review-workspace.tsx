"use client";

import { useState } from "react";
import type { PersonListItem } from "@coldmail/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TONES = ["warm", "direct", "brief"] as const;
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const facts = (p: PersonListItem) => [
  ...p.education.map((e) => `Studied at ${e.school}`),
  ...p.pastCompanies.map((c) => `Ex-${c.name}`),
  ...(p.company.isHiring ? [`${p.company.name} is hiring`] : []),
];

export function ReviewWorkspace({ people }: { people: PersonListItem[] }) {
  const [activeId, setActiveId] = useState(people[0]?.id);
  const [drafts, setDrafts] = useState<Record<number, { subject: string; body: string }>>({});
  const [tone, setTone] = useState<(typeof TONES)[number]>("warm");
  const person = people.find((p) => p.id === activeId);
  if (!person) return null;
  const d = drafts[person.id] ?? { subject: "", body: "" };
  const set = (patch: Partial<typeof d>) => setDrafts({ ...drafts, [person.id]: { ...d, ...patch } });
  const n = words(d.body);

  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <ul className="max-h-[70vh] divide-y divide-border overflow-y-auto rounded-lg border border-border bg-white text-sm">
        {people.map((p) => {
          const drafted = !!drafts[p.id]?.body;
          return (
            <li key={p.id}>
              <button onClick={() => setActiveId(p.id)} className={cn("flex w-full flex-col px-4 py-3 text-left hover:bg-black/5", p.id === activeId && "bg-black/5")}>
                <span className="font-medium">{p.name}</span>
                <span className="text-xs text-muted">{p.company.name} · {drafted ? "Draft saved locally" : "No draft yet"}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="space-y-4">
        <div className="rounded-lg border border-border bg-white p-4 text-sm">
          <p className="font-medium">{person.name} <span className="font-normal text-muted">· {person.title}, {person.company.name}</span></p>
          <p className="mt-1 text-muted">{person.company.sector} · {person.company.stage} · {person.company.city}</p>
        </div>

        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Facts the draft can use</p>
          <ul className="flex flex-wrap gap-2">
            {facts(person).map((f) => <li key={f} className="rounded-full bg-black/5 px-3 py-1 text-xs">{f}</li>)}
            {facts(person).length === 0 && <li className="text-sm text-muted">No shared facts recorded yet</li>}
          </ul>
        </div>

        <label className="block text-sm font-medium">
          Subject
          <input value={d.subject} onChange={(e) => set({ subject: e.target.value })} className="mt-1 block h-9 w-full rounded-md border border-border bg-white px-3 text-sm font-normal" />
        </label>
        <label className="block text-sm font-medium">
          Body
          <textarea value={d.body} onChange={(e) => set({ body: e.target.value })} rows={10} placeholder="Drafts will be written for you in a later stage. You can already write your own here." className="mt-1 block w-full rounded-md border border-border bg-white p-3 text-sm font-normal" />
        </label>
        <p className={cn("text-xs", n === 0 || (n >= 80 && n <= 120) ? "text-muted" : "text-amber-700")}>{n} words · aim for 80–120</p>

        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Tone" value={tone} onChange={(e) => setTone(e.target.value as typeof tone)} className="h-9 rounded-md border border-border bg-white px-2 text-sm capitalize">
            {TONES.map((t) => <option key={t}>{t}</option>)}
          </select>
          <Button variant="outline" disabled title="Available when drafting is built">Regenerate</Button>
          <Button disabled title="Available when sending is built">Send test</Button>
        </div>
      </div>
    </div>
  );
}
