"use client";

import { useEffect, useRef, useState } from "react";
import {
  DraftSchema,
  SendResultSchema,
  wordCount,
  type Draft,
  type PersonListItem,
  type Tone,
} from "@coldmail/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TONES: Tone[] = ["warm", "direct", "brief"];
const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export function ReviewWorkspace({
  people,
  drafts: initial,
}: {
  people: PersonListItem[];
  drafts: Draft[];
}) {
  const [drafts, setDrafts] = useState<Record<number, Draft>>(
    Object.fromEntries(initial.map((d) => [d.personId, d])),
  );
  const [activeId, setActiveId] = useState(people[0]?.id);
  const [tone, setTone] = useState<Tone>("warm");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const person = people.find((p) => p.id === activeId);
  const d = person ? drafts[person.id] : undefined;
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const keys = useRef({ move: (_by: number) => {}, send: () => {} }); // latest handlers, read by the stable listener below

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))
        return;
      if (e.key === "j") keys.current.move(1);
      else if (e.key === "k") keys.current.move(-1);
      else if (e.key === "e") {
        e.preventDefault();
        bodyRef.current?.focus();
      } else if (e.key === "s") keys.current.send();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!person || !d) return null;

  const edit = (patch: Partial<Draft>) => setDrafts({ ...drafts, [person.id]: { ...d, ...patch } });
  const run = async (name: string, fn: () => Promise<string>) => {
    setBusy(name);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await fn() });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy("");
  };
  const check = async (res: Response) => {
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
    return body;
  };

  const persist = async () => {
    const saved = DraftSchema.parse(
      await check(
        await fetch(`/api/compose/drafts/${d.id}`, {
          ...post({ subject: d.subject, body: d.body }),
          method: "PUT",
        }),
      ),
    );
    setDrafts({ ...drafts, [person.id]: saved });
  };
  const save = () =>
    run("save", async () => {
      await persist();
      return "Saved";
    });
  const regenerate = () =>
    run("regen", async () => {
      const fresh = DraftSchema.parse(
        await check(await fetch("/api/compose/compose/draft", post({ personId: person.id, tone }))),
      );
      setDrafts({ ...drafts, [person.id]: fresh });
      return `Rewrote it in a ${tone} tone`;
    });

  const send = () =>
    run("send", async () => {
      await persist(); // never send an unsaved edit; a failed save aborts the send
      const r = SendResultSchema.parse(
        await check(await fetch("/api/outreach/outreach/send", post({ draftId: d.id }))),
      );
      return `Sent to ${r.deliveredTo}${r.safeMode ? " (safe mode)" : ""}${r.previewUrl ? ` · preview: ${r.previewUrl}` : ""}`;
    });

  keys.current = {
    move: (by) => {
      const i = people.findIndex((p) => p.id === activeId);
      const next = people[Math.min(people.length - 1, Math.max(0, i + by))];
      if (next) {
        setActiveId(next.id);
        setMsg(null);
      }
    },
    send: () => {
      if (busy === "") void send();
    },
  };

  const n = wordCount(d.body);
  return (
    <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
      <ul className="max-h-[70vh] divide-y divide-border overflow-y-auto rounded-lg border border-border bg-white text-sm">
        {people.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => {
                setActiveId(p.id);
                setMsg(null);
              }}
              className={cn(
                "flex w-full flex-col px-4 py-3 text-left hover:bg-black/5",
                p.id === activeId && "bg-black/5",
              )}
            >
              <span className="font-medium">{p.name}</span>
              <span className="text-xs text-muted">
                {p.company.name}
                {drafts[p.id]?.edited && " · edited"}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="space-y-4">
        <div className="rounded-lg border border-border bg-white p-4 text-sm">
          <p className="font-medium">
            {person.name}{" "}
            <span className="font-normal text-muted">
              · {person.title}, {person.company.name}
            </span>
          </p>
          <p className="mt-1 text-muted">
            {[person.company.sector, person.company.stage, person.company.city]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
            Facts used
          </p>
          <ul className="flex flex-wrap gap-2">
            {d.factsUsed.map((f) => (
              <li key={f} className="rounded-full bg-black/5 px-3 py-1 text-xs">
                {f}
              </li>
            ))}
            {d.factsUsed.length === 0 && (
              <li className="text-sm text-muted">No shared facts, so this draft stays generic</li>
            )}
          </ul>
        </div>

        <label className="block text-sm font-medium">
          Subject
          <input
            value={d.subject}
            onChange={(e) => edit({ subject: e.target.value })}
            className="mt-1 block h-9 w-full rounded-md border border-border bg-white px-3 text-sm font-normal"
          />
        </label>
        <label className="block text-sm font-medium">
          Body
          <textarea
            value={d.body}
            onChange={(e) => edit({ body: e.target.value })}
            rows={12}
            className="mt-1 block w-full rounded-md border border-border bg-white p-3 text-sm font-normal"
          />
        </label>
        <p className={cn("text-xs", n >= 80 && n <= 120 ? "text-muted" : "text-amber-700")}>
          {n} words · aim for 80–120
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" disabled={busy !== ""} onClick={save}>
            {busy === "save" ? "Saving…" : "Save"}
          </Button>
          <select
            aria-label="Tone"
            value={tone}
            onChange={(e) => setTone(e.target.value as Tone)}
            className="h-9 rounded-md border border-border bg-white px-2 text-sm capitalize"
          >
            {TONES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <Button variant="outline" disabled={busy !== ""} onClick={regenerate}>
            {busy === "regen" ? "Writing…" : "Regenerate"}
          </Button>
          <Button disabled={busy !== ""} onClick={send}>
            {busy === "send" ? "Sending…" : "Send test"}
          </Button>
        </div>
        {msg && (
          <p
            role={msg.ok ? "status" : "alert"}
            className={cn("text-sm", msg.ok ? "text-green-700" : "text-red-600")}
          >
            {msg.text}
          </p>
        )}
      </div>
    </div>
  );
}
