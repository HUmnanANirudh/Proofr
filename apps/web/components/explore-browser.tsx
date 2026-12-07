"use client";

import { useEffect, useState } from "react";
import {
  EXPLORE_PAGE_SIZE,
  ExploreResultSchema,
  ListSchema,
  type ExploreResult,
  type List,
} from "@coldmail/shared";
import { z } from "zod";
import { EmailBadge } from "@/components/email-badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Chip, EmptyState, Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";

const EMPTY = { q: "", sector: "", stage: "", city: "", hiring: false };

export function ExploreBrowser({
  initial,
  initialLists,
}: {
  initial: ExploreResult;
  initialLists: List[];
}) {
  const [f, setF] = useState(EMPTY);
  const [page, setPage] = useState(0);
  const [data, setData] = useState(initial);
  const [lists, setLists] = useState(initialLists);
  const [target, setTarget] = useState(initialLists[0]?.id ?? 0);
  const [newName, setNewName] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page) });
    for (const k of ["q", "sector", "stage", "city"] as const) if (f[k]) params.set(k, f[k]);
    if (f.hiring) params.set("hiring", "true");
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        setData(ExploreResultSchema.parse(await api(`/match/explore?${params}`)));
      } catch (e) {
        setMsg({ ok: false, text: (e as Error).message });
      }
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [f, page]);

  const set = (patch: Partial<typeof EMPTY>) => {
    setF({ ...f, ...patch });
    setPage(0);
  };
  const add = async (personId: number, name: string) => {
    if (!target) return setMsg({ ok: false, text: "Create a list first." });
    try {
      await api(`/match/lists/${target}/members`, jsonInit("POST", { personIds: [personId] }));
      const l = lists.find((x) => x.id === target);
      setMsg({ ok: true, text: `Added ${name} to ${l?.name}.` });
      setLists(z.array(ListSchema).parse(await api("/match/lists")));
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };
  const create = async () => {
    try {
      const made = ListSchema.parse(await api("/match/lists", jsonInit("POST", { name: newName })));
      setLists([...lists, made]);
      setTarget(made.id);
      setNewName("");
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  const facet = (key: "sector" | "stage" | "city", label: string, options: string[]) => (
    <Select aria-label={label} value={f[key]} onChange={(e) => set({ [key]: e.target.value })}>
      <option value="">{label}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </Select>
  );
  const pages = Math.max(1, Math.ceil(data.total / EXPLORE_PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Search"
          placeholder="Search founders or companies"
          value={f.q}
          onChange={(e) => set({ q: e.target.value })}
          className="w-64"
        />
        {facet("sector", "All sectors", data.facets.sectors)}
        {facet("stage", "All stages", data.facets.stages)}
        {facet("city", "All cities", data.facets.cities)}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={f.hiring}
            onChange={(e) => set({ hiring: e.target.checked })}
          />
          Hiring now
        </label>
        {JSON.stringify(f) !== JSON.stringify(EMPTY) && (
          <Button size="sm" variant="ghost" onClick={() => set(EMPTY)}>
            Clear filters
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3 text-sm">
        <span className="font-medium">Add to</span>
        <Select
          aria-label="List"
          value={target}
          onChange={(e) => setTarget(Number(e.target.value))}
          disabled={lists.length === 0}
        >
          {lists.length === 0 && <option value={0}>No lists yet</option>}
          {lists.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} ({l.count})
            </option>
          ))}
        </Select>
        <Input
          aria-label="New list name"
          placeholder="New list name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="w-48"
        />
        <Button size="sm" variant="outline" disabled={!newName.trim()} onClick={create}>
          Create list
        </Button>
      </div>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}

      {data.items.length === 0 ? (
        <EmptyState title="No one matches">
          Try removing a filter or searching for something else.
        </EmptyState>
      ) : (
        <ul
          className={`divide-y divide-border rounded-xl border border-border bg-surface text-sm ${loading ? "opacity-60" : ""}`}
        >
          {data.items.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {p.name} <span className="font-normal text-muted">· {p.title ?? "Founder"}</span>
                </p>
                <p className="text-muted">
                  {p.company.name}
                  {p.company.oneLiner && ` · ${p.company.oneLiner}`}
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {[p.company.sector, p.company.stage, p.company.city].filter(Boolean).map((t) => (
                    <Chip key={t}>{t}</Chip>
                  ))}
                  {p.company.isHiring && <Chip tone="accent">Hiring</Chip>}
                </div>
              </div>
              <EmailBadge status={p.email?.status} />
              <Button size="sm" variant="outline" onClick={() => add(p.id, p.name)}>
                Add to list
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-2 text-sm">
        <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
          Previous
        </Button>
        <span className="text-muted">
          Page {page + 1} of {pages} · {data.total} founders
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={page + 1 >= pages}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
