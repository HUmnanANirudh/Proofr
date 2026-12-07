"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { EmptyState, Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";

const TABLES = ["companies", "people", "emails"] as const;
const Data = z.object({
  columns: z.array(z.string()),
  editable: z.array(z.string()),
  rows: z.array(z.record(z.unknown())),
});
type Data = z.infer<typeof Data>;

export function DataBrowser() {
  const [table, setTable] = useState<(typeof TABLES)[number]>("companies");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Data | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const query = `q=${encodeURIComponent(q)}`;

  const load = useCallback(async () => {
    try {
      setData(Data.parse(await api(`/admin/data/${table}?${query}&page=${page}`)));
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  }, [table, query, page]);
  useEffect(() => {
    const t = setTimeout(() => void load(), 250); // wait for the typing to settle
    return () => clearTimeout(t);
  }, [load]);

  const save = async (id: number, column: string, value: string) => {
    setMsg(null);
    try {
      await api(`/admin/data/${table}`, jsonInit("PATCH", { id, column, value }));
      setMsg({ ok: true, text: "Saved." });
      await load();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
      await load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {TABLES.map((t) => (
          <Button
            key={t}
            size="sm"
            variant={t === table ? "default" : "outline"}
            onClick={() => {
              setTable(t);
              setPage(0);
              setData(null);
            }}
          >
            {t}
          </Button>
        ))}
        <Input
          aria-label="Search"
          placeholder="Search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          className="w-56"
        />
        <Button size="sm" variant="outline" asChild>
          <a href={`/api/admin/data/${table}?${query}&format=csv`}>Export CSV</a>
        </Button>
      </div>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
      {!data ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : data.rows.length === 0 ? (
        <EmptyState title="No rows">Nothing matches that search.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                {data.columns.map((c) => (
                  <th key={c} className="whitespace-nowrap px-3 py-2 font-medium">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={String(r.id)} className="border-t border-border">
                  {data.columns.map((c) => (
                    <td key={c} className="max-w-64 px-3 py-1.5">
                      {data.editable.includes(c) ? (
                        <input
                          aria-label={`${c} of row ${String(r.id)}`}
                          defaultValue={String(r[c] ?? "")}
                          onBlur={(e) =>
                            e.target.value !== String(r[c] ?? "") &&
                            void save(Number(r.id), c, e.target.value)
                          }
                          className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 hover:border-border focus:border-primary"
                        />
                      ) : (
                        <span className="block truncate text-muted">
                          {r[c] === null || r[c] === undefined ? "" : String(r[c])}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>
          Previous
        </Button>
        <span className="text-xs text-muted">Page {page + 1}</span>
        <Button
          size="sm"
          variant="outline"
          disabled={!data || data.rows.length < 50}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
