"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ListDetailSchema, ListSchema, type List, type ListDetail } from "@coldmail/shared";
import { z } from "zod";
import { EmailBadge } from "@/components/email-badge";
import { Button } from "@/components/ui/button";
import { EmptyState, Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";

const MAX_BATCH = 20;

export function ListsBoard({ initial }: { initial: List[] }) {
  const router = useRouter();
  const [lists, setLists] = useState(initial);
  const [openId, setOpenId] = useState<number | null>(initial[0]?.id ?? null);
  const [detail, setDetail] = useState<ListDetail | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = async () => setLists(z.array(ListSchema).parse(await api("/match/lists")));
  useEffect(() => {
    if (openId === null) return setDetail(null);
    api(`/match/lists/${openId}`)
      .then((d) => setDetail(ListDetailSchema.parse(d)))
      .catch((e: Error) => setMsg({ ok: false, text: e.message }));
  }, [openId]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  };
  const remove = (personId: number) =>
    run(async () => {
      await api(`/match/lists/${openId}/members/${personId}`, jsonInit("DELETE"));
      setDetail(ListDetailSchema.parse(await api(`/match/lists/${openId}`)));
      await reload();
    });
  const dropList = () =>
    run(async () => {
      await api(`/match/lists/${openId}`, jsonInit("DELETE"));
      const rest = lists.filter((l) => l.id !== openId);
      setLists(rest);
      setOpenId(rest[0]?.id ?? null);
    });
  const draft = () =>
    run(async () => {
      const ids = detail!.members.slice(0, MAX_BATCH).map((m) => m.id);
      await api("/compose/compose/batch", jsonInit("POST", { personIds: ids }));
      router.push("/review");
    });

  if (lists.length === 0)
    return (
      <EmptyState title="No lists yet" href="/explore" cta="Explore the startups">
        Find founders on the Explore page and add them to a list.
      </EmptyState>
    );
  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <ul className="divide-y divide-border self-start rounded-xl border border-border bg-surface text-sm">
        {lists.map((l) => (
          <li key={l.id}>
            <button
              aria-current={l.id === openId}
              onClick={() => setOpenId(l.id)}
              className={`flex w-full justify-between px-4 py-3 text-left hover:bg-foreground/5 ${l.id === openId ? "bg-primary-soft font-medium" : ""}`}
            >
              {l.name}
              <span className="tabular text-muted">{l.count}</span>
            </button>
          </li>
        ))}
      </ul>
      <section className="space-y-4">
        {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
        {detail &&
          (detail.members.length === 0 ? (
            <EmptyState title="This list is empty" href="/explore" cta="Add founders">
              Add founders from the Explore page.
            </EmptyState>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="mr-auto text-lg font-semibold">{detail.name}</h2>
                <Button disabled={busy} onClick={draft}>
                  {busy ? "Writing…" : `Draft emails for this list`}
                </Button>
                <Button variant="ghost" disabled={busy} onClick={dropList}>
                  Delete list
                </Button>
              </div>
              {detail.members.length > MAX_BATCH && (
                <p className="text-xs text-muted">
                  Drafts are written for the first {MAX_BATCH} founders at a time.
                </p>
              )}
              <ul className="divide-y divide-border rounded-xl border border-border bg-surface text-sm">
                {detail.members.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {m.name} <span className="font-normal text-muted">· {m.company.name}</span>
                      </p>
                      <p className="text-muted">{m.address ?? "No address found yet"}</p>
                    </div>
                    <EmailBadge status={m.email?.status} />
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => remove(m.id)}>
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          ))}
      </section>
    </div>
  );
}
