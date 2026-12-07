"use client";

import { useEffect, useRef, useState } from "react";
import {
  DraftSchema,
  SendResultSchema,
  deliverability,
  renderMerge,
  type Draft,
  type MergeContext,
  type PersonListItem,
  type Resume,
  type Template,
  type Tone,
} from "@coldmail/shared";
import { DraftActions, type Busy } from "@/components/drafts/draft-actions";
import { DraftFields } from "@/components/drafts/draft-fields";
import { CheckPanel, Preview } from "@/components/drafts/mail-checks";
import { PeopleList } from "@/components/drafts/people-list";
import { TemplateBar } from "@/components/drafts/template-bar";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";

export function DraftsWorkspace({
  people,
  drafts: initial,
  templates: initialTemplates,
  myName,
  resumes,
  footer,
}: {
  people: PersonListItem[];
  drafts: Draft[];
  templates: Template[];
  myName: string;
  resumes: Resume[];
  footer?: React.ReactNode;
}) {
  const [drafts, setDrafts] = useState<Record<number, Draft>>(
    Object.fromEntries(initial.map((d) => [d.personId, d])),
  );
  const [activeId, setActiveId] = useState(people[0]?.id);
  const [tone, setTone] = useState<Tone>("warm");
  const [templates, setTemplates] = useState(initialTemplates);
  const [dirty, setDirty] = useState(false);
  const [autosave, setAutosave] = useState("");
  const [busy, setBusy] = useState<Busy>("");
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

  const subject = d?.subject;
  const body = d?.body;
  const draftId = d?.id;
  const resumeId = d?.resumeId;
  // Autosave 3 s after the last keystroke. It stores the text as typed, tags and all.
  useEffect(() => {
    if (!dirty || draftId === undefined || subject === undefined || body === undefined) return;
    setAutosave("Saving…");
    const t = setTimeout(async () => {
      try {
        await api(`/compose/drafts/${draftId}`, jsonInit("PUT", { subject, body, resumeId }));
        setDirty(false);
        setAutosave("Saved");
      } catch {
        setAutosave("Autosave failed. Use Save changes.");
      }
    }, 3000);
    return () => clearTimeout(t);
  }, [dirty, draftId, subject, body, resumeId]);

  if (!person || !d) return null;

  const firstFact = d.factsUsed.find((f) => !f.startsWith(`${person.company.name}:`)) ?? "";
  const ctx: MergeContext = {
    first_name: person.name.split(" ")[0] ?? person.name,
    company: person.company.name,
    shared_fact: firstFact,
    my_name: myName,
  };
  const filled = { subject: renderMerge(d.subject, ctx), body: renderMerge(d.body, ctx) };
  const check = deliverability({
    ...filled,
    firstName: ctx.first_name,
    sharedFact: firstFact,
    hasAttachment: d.resumeId !== "none" && resumes.length > 0,
  });

  const edit = (patch: Partial<Draft>) => {
    setDirty(true);
    setDrafts({ ...drafts, [person.id]: { ...d, ...patch, edited: true } });
  };
  const put = (next: Draft) => setDrafts({ ...drafts, [person.id]: next });
  const run = async (name: Exclude<Busy, "">, fn: () => Promise<string>) => {
    setBusy(name);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await fn() });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy("");
  };
  const persist = async (text: { subject: string; body: string } = d) => {
    const payload = { ...text, resumeId: d.resumeId };
    put(DraftSchema.parse(await api(`/compose/drafts/${d.id}`, jsonInit("PUT", payload))));
    setDirty(false);
  };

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
      setDirty(false);
      return `Rewritten in a ${tone} tone.`;
    });
  const scheduleNow = (ids: number[]) =>
    run("schedule", async () => {
      await persist(filled); // the job copies the saved text, so save the current edit first
      await api("/outreach/outreach/schedule", jsonInit("POST", { draftIds: ids }));
      return `Scheduled ${ids.length} ${ids.length === 1 ? "email" : "emails"}. See the times on the Schedule page.`;
    });
  const send = () =>
    run("send", async () => {
      await persist(filled); // merge tags are filled in for good; a failed save aborts the send
      const r = SendResultSchema.parse(
        await api("/outreach/outreach/send", jsonInit("POST", { draftId: d.id })),
      );
      return `Sent to ${r.deliveredTo}${r.safeMode ? " (your test address; the founder wasn't emailed)" : ""}.${r.previewUrl ? ` Preview: ${r.previewUrl}` : ""}`;
    });

  const select = (id: number) => {
    if (dirty) {
      // Flush the pending autosave before the editor switches to someone else.
      void api(
        `/compose/drafts/${d.id}`,
        jsonInit("PUT", { subject: d.subject, body: d.body, resumeId: d.resumeId }),
      );
      setDirty(false);
    }
    setActiveId(id);
    setMsg(null);
  };

  keys.current = {
    move: (by) => {
      const next =
        people[
          Math.min(people.length - 1, Math.max(0, people.findIndex((p) => p.id === activeId) + by))
        ];
      if (next) select(next.id);
    },
    send: () => {
      if (busy === "") void send();
    },
  };

  const changed = filled.subject !== d.subject || filled.body !== d.body;
  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <PeopleList people={people} drafts={drafts} activeId={activeId} onSelect={select} />

      <section key={person.id} className="fade-in min-w-0 space-y-5">
        <div>
          <h2 className="text-xl font-semibold">{person.name}</h2>
          <p className="text-sm text-muted">
            {[person.title, person.company.name, person.company.city].filter(Boolean).join(" · ")}
          </p>
        </div>

        <DraftFields draft={d} resumes={resumes} bodyRef={bodyRef} onEdit={edit} />
        <CheckPanel result={check} />
        {changed && <Preview {...filled} />}

        <div className="z-10 space-y-2 border-t border-border bg-background py-3 lg:sticky lg:bottom-0">
          {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
          <DraftActions
            busy={busy}
            tone={tone}
            edited={d.edited}
            draftCount={Object.keys(drafts).length}
            onTone={setTone}
            onSave={save}
            onRewrite={rewrite}
            onScheduleThis={() => scheduleNow([d.id])}
            onScheduleAll={() => scheduleNow(Object.values(drafts).map((x) => x.id))}
            onSend={send}
          />
          {autosave && (
            <p className="text-xs text-muted" aria-live="polite">
              {autosave}
            </p>
          )}
        </div>

        <TemplateBar
          templates={templates}
          onTemplates={setTemplates}
          current={{ subject: d.subject, body: d.body }}
          onUse={(t) => edit({ subject: t.subject, body: t.body })}
        />
        {footer}
      </section>
    </div>
  );
}
