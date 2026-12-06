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
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Chip, Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";
import { cn } from "@/lib/utils";

const TONES: [Tone, string][] = [
  ["warm", "Warm"],
  ["direct", "Direct"],
  ["brief", "Brief"],
];
const Key = ({ k }: { k: string }) => (
  <kbd className="rounded border border-border bg-surface px-1.5 font-sans text-xs">{k}</kbd>
);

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
  const put = (next: Draft) => setDrafts({ ...drafts, [person.id]: next });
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
  const persist = async () =>
    put(
      DraftSchema.parse(
        await api(`/compose/drafts/${d.id}`, jsonInit("PUT", { subject: d.subject, body: d.body })),
      ),
    );

  const save = () =>
    run("save", async () => {
      await persist();
      return "Saved. Your changes are kept.";
    });
  const rewrite = () =>
    run("rewrite", async () => {
      put(
        DraftSchema.parse(
          await api("/compose/compose/draft", jsonInit("POST", { personId: person.id, tone })),
        ),
      );
      return `Rewritten in a ${tone} tone.`;
    });
  const send = () =>
    run("send", async () => {
      await persist(); // never send an unsaved edit; a failed save aborts the send
      const r = SendResultSchema.parse(
        await api("/outreach/outreach/send", jsonInit("POST", { draftId: d.id })),
      );
      return `Sent to ${r.deliveredTo}${r.safeMode ? " (your test address; the founder wasn't emailed)" : ""}.${r.previewUrl ? ` Preview: ${r.previewUrl}` : ""}`;
    });

  keys.current = {
    move: (by) => {
      const next =
        people[
          Math.min(people.length - 1, Math.max(0, people.findIndex((p) => p.id === activeId) + by))
        ];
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
  const fine = n >= 80 && n <= 120;
  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_1fr]">
      <ul className="max-h-[70vh] divide-y divide-border overflow-y-auto rounded-xl border border-border bg-surface text-sm">
        {people.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => {
                setActiveId(p.id);
                setMsg(null);
              }}
              aria-current={p.id === activeId}
              className={cn(
                "flex w-full flex-col px-4 py-3 text-left transition-colors hover:bg-foreground/5",
                p.id === activeId && "bg-primary-soft",
              )}
            >
              <span className="font-medium">{p.name}</span>
              <span className="text-xs text-muted">
                {p.company.name}
                {drafts[p.id]?.edited && " · edited by you"}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <section className="space-y-5">
        <div>
          <h2 className="text-xl font-semibold">{person.name}</h2>
          <p className="text-sm text-muted">
            {[person.title, person.company.name, person.company.city].filter(Boolean).join(" · ")}
          </p>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold">What this email draws on</h3>
          <ul className="flex flex-wrap gap-2">
            {d.factsUsed.map((f) => (
              <li key={f}>
                <Chip>{f}</Chip>
              </li>
            ))}
            {d.factsUsed.length === 0 && (
              <li className="text-sm text-muted">
                You have nothing in common on record yet, so this one stays general.
              </li>
            )}
          </ul>
        </div>

        <Field label="Subject">
          <Input value={d.subject} onChange={(e) => edit({ subject: e.target.value })} />
        </Field>
        <Field label="Message" hint={`${n} words. Short emails get answered: aim for 80 to 120.`}>
          <Textarea
            ref={bodyRef}
            rows={12}
            value={d.body}
            onChange={(e) => edit({ body: e.target.value })}
            className={cn(!fine && "border-warn/50")}
          />
        </Field>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" disabled={busy !== ""} onClick={save}>
            {busy === "save" ? "Saving…" : "Save changes"}
          </Button>
          <Select aria-label="Tone" value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
            {TONES.map(([t, label]) => (
              <option key={t} value={t}>
                {label}
              </option>
            ))}
          </Select>
          <Button variant="outline" disabled={busy !== ""} onClick={rewrite}>
            {busy === "rewrite" ? "Writing…" : "Rewrite"}
          </Button>
          <Button className="ml-auto" disabled={busy !== ""} onClick={send}>
            {busy === "send" ? "Sending…" : "Send me a test"}
          </Button>
        </div>
        {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
        <p className="text-xs text-muted">
          Shortcuts: <Key k="J" /> <Key k="K" /> move between people · <Key k="E" /> edit the
          message · <Key k="S" /> send a test
        </p>
      </section>
    </div>
  );
}
