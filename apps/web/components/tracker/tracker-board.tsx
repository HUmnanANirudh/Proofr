"use client";

import { useState } from "react";
import { BoardCardSchema, STATUSES, type BoardCard, type Status } from "@coldmail/shared";
import { LABEL } from "@/components/tracker/labels";
import { TrackerCard } from "@/components/tracker/tracker-card";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";
import { cn } from "@/lib/utils";

const DONE: Status[] = ["closed", "no_reply"];

/** Drag-and-drop columns. Cards update optimistically; notes save on blur, not per keystroke. */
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
                if (cards.find((c) => c.personId === id)?.status !== key)
                  void patch(id, { status: key });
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
                return (
                  <TrackerCard
                    key={c.personId}
                    card={c}
                    overdue={due !== "" && due < today && !DONE.includes(key)}
                    onPatch={(p) => patch(c.personId, p)}
                    onType={(note) => typeNote(c.personId, note)}
                  />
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
