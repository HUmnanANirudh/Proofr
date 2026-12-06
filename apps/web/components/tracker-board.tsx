"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { BoardCardSchema, STATUSES, type BoardCard, type Status } from "@coldmail/shared";

const LABEL: Record<Status, string> = {
  drafted: "Drafted",
  sent: "Sent",
  replied: "Replied",
  meeting: "Meeting",
  closed: "Closed",
  no_reply: "No reply",
};

export function TrackerBoard({ initial }: { initial: BoardCard[] }) {
  const [cards, setCards] = useState(initial);
  const [error, setError] = useState("");
  const [over, setOver] = useState<Status | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  const patch = async (
    personId: number,
    body: Partial<Pick<BoardCard, "status" | "note" | "followUpAt">>,
  ) => {
    setError("");
    try {
      const res = await fetch(`/api/outreach/outreach/${personId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const saved = BoardCardSchema.parse(await res.json());
      setCards((cs) => cs.map((c) => (c.personId === personId ? saved : c)));
    } catch (e) {
      setError(`Couldn't save that change: ${(e as Error).message}`);
    }
  };
  // Notes save on blur, so typing doesn't write an event per keystroke.
  const typeNote = (personId: number, note: string) =>
    setCards((cs) => cs.map((c) => (c.personId === personId ? { ...c, note } : c)));

  return (
    <>
      {error && (
        <p role="alert" className="mb-3 text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="grid gap-4 overflow-x-auto md:grid-cols-3 xl:grid-cols-6">
        {STATUSES.map((key) => {
          const col = cards.filter((c) => c.status === key);
          return (
            <section
              key={key}
              aria-label={LABEL[key]}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(key);
              }}
              onDragLeave={() => setOver((o) => (o === key ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const id = Number(e.dataTransfer.getData("text/plain"));
                const card = cards.find((c) => c.personId === id);
                if (card && card.status !== key) void patch(id, { status: key });
              }}
              className={cn(
                "min-h-40 space-y-3 rounded-lg bg-black/5 p-3 transition-colors",
                over === key && "bg-black/10 ring-2 ring-primary/40",
              )}
            >
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
                {LABEL[key]} · {col.length}
              </h2>
              {col.map((c) => {
                const due = c.followUpAt?.slice(0, 10) ?? "";
                const overdue = due !== "" && due < today && key !== "closed" && key !== "no_reply";
                return (
                  <article
                    key={c.personId}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", String(c.personId))}
                    className="cursor-grab space-y-2 rounded-md border border-border bg-white p-3 text-sm active:cursor-grabbing"
                  >
                    <p className="font-medium">
                      {c.name} <span className="font-normal text-muted">· {c.company}</span>
                    </p>
                    <select
                      aria-label="Status"
                      value={c.status}
                      onChange={(e) => patch(c.personId, { status: e.target.value as Status })}
                      className="h-8 w-full rounded border border-border px-1 text-xs"
                    >
                      {STATUSES.map((k) => (
                        <option key={k} value={k}>
                          {LABEL[k]}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label="Note"
                      placeholder="Note"
                      value={c.note ?? ""}
                      onChange={(e) => typeNote(c.personId, e.target.value)}
                      onBlur={(e) => patch(c.personId, { note: e.target.value })}
                      className="h-8 w-full rounded border border-border px-2 text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        aria-label="Follow-up date"
                        type="date"
                        value={due}
                        onChange={(e) => patch(c.personId, { followUpAt: e.target.value || null })}
                        className="h-8 flex-1 rounded border border-border px-1 text-xs"
                      />
                      {overdue && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-800">
                          Overdue
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
              {col.length === 0 && <p className="text-xs text-muted">Drop a card here</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
