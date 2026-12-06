"use client";

import { useState } from "react";
import type { PersonListItem } from "@coldmail/shared";
import { Button } from "@/components/ui/button";

const STATUSES = [
  ["drafted", "Drafted"], ["sent", "Sent"], ["replied", "Replied"],
  ["meeting", "Meeting"], ["closed", "Closed"], ["no_reply", "No reply"],
] as const;
type Status = (typeof STATUSES)[number][0];
type Card = { personId: number; status: Status; note: string; followUp: string };

export function TrackerBoard({ people }: { people: PersonListItem[] }) {
  const [cards, setCards] = useState<Card[]>([]);
  const [pick, setPick] = useState("");
  const today = new Date().toISOString().slice(0, 10);
  const available = people.filter((p) => !cards.some((c) => c.personId === p.id));
  const patch = (id: number, p: Partial<Card>) => setCards(cards.map((c) => (c.personId === id ? { ...c, ...p } : c)));

  return (
    <>
      <div className="mb-4 flex gap-3">
        <select aria-label="Person" value={pick} onChange={(e) => setPick(e.target.value)} className="h-9 rounded-md border border-border bg-white px-2 text-sm">
          <option value="">Add a person…</option>
          {available.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.company.name}</option>)}
        </select>
        <Button
          disabled={!pick}
          onClick={() => { setCards([...cards, { personId: Number(pick), status: "drafted", note: "", followUp: "" }]); setPick(""); }}
        >Add</Button>
      </div>

      <div className="grid gap-4 overflow-x-auto md:grid-cols-3 xl:grid-cols-6">
        {STATUSES.map(([key, label]) => {
          const col = cards.filter((c) => c.status === key);
          return (
            <section key={key} aria-label={label} className="min-h-40 space-y-3 rounded-lg bg-black/5 p-3">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{label} · {col.length}</h2>
              {col.map((c) => {
                const p = people.find((x) => x.id === c.personId);
                const overdue = c.followUp !== "" && c.followUp < today && key !== "closed";
                return (
                  <article key={c.personId} className="space-y-2 rounded-md border border-border bg-white p-3 text-sm">
                    <p className="font-medium">{p?.name} <span className="font-normal text-muted">· {p?.company.name}</span></p>
                    <select aria-label="Status" value={c.status} onChange={(e) => patch(c.personId, { status: e.target.value as Status })} className="h-8 w-full rounded border border-border px-1 text-xs">
                      {STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                    <input aria-label="Note" placeholder="Note" value={c.note} onChange={(e) => patch(c.personId, { note: e.target.value })} className="h-8 w-full rounded border border-border px-2 text-xs" />
                    <div className="flex items-center gap-2">
                      <input aria-label="Follow-up date" type="date" value={c.followUp} onChange={(e) => patch(c.personId, { followUp: e.target.value })} className="h-8 flex-1 rounded border border-border px-1 text-xs" />
                      {overdue && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-800">Overdue</span>}
                    </div>
                  </article>
                );
              })}
              {col.length === 0 && <p className="text-xs text-muted">Empty</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
