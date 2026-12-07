"use client";

import { useState } from "react";
import { BoardCardSchema, STATUSES, type BoardCard, type Status } from "@coldmail/shared";
import { Chip, Notice } from "@/components/ui/page";
import { Input, Select } from "@/components/ui/field";
import { api, jsonInit } from "@/lib/api";
import { cn } from "@/lib/utils";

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
      const saved = BoardCardSchema.parse(
        await api(`/outreach/outreach/${personId}`, jsonInit("PATCH", body)),
      );
      setCards((cs) => cs.map((c) => (c.personId === personId ? saved : c)));
    } catch (e) {
      setError(`We couldn't save that change (${(e as Error).message}). Please try again.`);
    }
  };
  // Notes save on blur, so typing doesn't write an event per keystroke.
  const typeNote = (personId: number, note: string) =>
    setCards((cs) => cs.map((c) => (c.personId === personId ? { ...c, note } : c)));

  return (
    <>
      {error && (
        <div className="mb-4">
          <Notice ok={false}>{error}</Notice>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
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
                "min-h-40 space-y-3 rounded-xl bg-foreground/[0.04] p-3 transition-colors duration-150",
                over === key && "bg-primary-soft ring-2 ring-primary/40",
              )}
            >
              <h2 className="flex items-center justify-between px-1 text-sm font-semibold">
                {LABEL[key]} <span className="tabular font-normal text-muted">{col.length}</span>
              </h2>
              {col.map((c) => {
                const due = c.followUpAt?.slice(0, 10) ?? "";
                const overdue = due !== "" && due < today && key !== "closed" && key !== "no_reply";
                return (
                  <article
                    key={c.personId}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", String(c.personId))}
                    className="cursor-grab space-y-2 rounded-lg border border-border bg-surface p-3 text-sm active:cursor-grabbing"
                  >
                    <p className="font-medium">{c.name}</p>
                    <p className="-mt-1.5 text-xs text-muted">{c.company}</p>
                    <Select
                      aria-label={`Status for ${c.name}`}
                      className="h-8 w-full text-xs"
                      value={c.status}
                      onChange={(e) => patch(c.personId, { status: e.target.value as Status })}
                    >
                      {STATUSES.map((k) => (
                        <option key={k} value={k}>
                          {LABEL[k]}
                        </option>
                      ))}
                    </Select>
                    <Input
                      aria-label={`Note for ${c.name}`}
                      placeholder="Add a note"
                      className="h-8 text-xs"
                      value={c.note ?? ""}
                      onChange={(e) => typeNote(c.personId, e.target.value)}
                      onBlur={(e) => patch(c.personId, { note: e.target.value })}
                    />
                    <div className="flex items-center gap-2">
                      <Input
                        aria-label={`Follow up with ${c.name} on`}
                        type="date"
                        className="h-8 flex-1 text-xs"
                        value={due}
                        onChange={(e) => patch(c.personId, { followUpAt: e.target.value || null })}
                      />
                      {overdue && <Chip className="bg-danger-soft text-danger">Overdue</Chip>}
                    </div>
                  </article>
                );
              })}
              {col.length === 0 && <p className="px-1 text-xs text-muted">Drag a card here</p>}
            </section>
          );
        })}
      </div>
    </>
  );
}
