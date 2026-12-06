"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type { RankedPerson } from "@coldmail/shared";
import { EmailBadge } from "@/components/email-badge";
import { PersonDrawer } from "@/components/person-drawer";
import { Button } from "@/components/ui/button";

const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x))].sort();

export function PeopleTable({ people }: { people: RankedPerson[] }) {
  const [f, setF] = useState({ sector: "", stage: "", city: "" });
  const [openId, setOpenId] = useState<number | null>(null);
  const close = useCallback(() => setOpenId(null), []);
  const router = useRouter();
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toggle = (id: number) =>
    setPicked(
      picked.includes(id)
        ? picked.filter((x) => x !== id)
        : picked.length < 20
          ? [...picked, id]
          : picked,
    );

  const draft = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/compose/compose/batch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ personIds: picked }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      router.push("/review");
    } catch (e) {
      setError(`Couldn't write drafts: ${(e as Error).message}`);
      setBusy(false);
    }
  };

  const options = useMemo(
    () => ({
      sector: uniq(people.map((p) => p.company.sector)),
      stage: uniq(people.map((p) => p.company.stage)),
      city: uniq(people.map((p) => p.company.city)),
    }),
    [people],
  );
  const rows = people.filter((p) =>
    (["sector", "stage", "city"] as const).every((k) => !f[k] || p.company[k] === f[k]),
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {(["sector", "stage", "city"] as const).map((k) => (
          <select
            key={k}
            aria-label={k}
            value={f[k]}
            onChange={(e) => setF({ ...f, [k]: e.target.value })}
            className="h-9 rounded-md border border-border bg-white px-2 text-sm capitalize"
          >
            <option value="">All {k}s</option>
            {options[k].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ))}
        <span className="ml-auto flex items-center gap-3">
          {error && (
            <span role="alert" className="text-sm text-red-600">
              {error}
            </span>
          )}
          <span className="text-sm text-muted">{picked.length} selected (max 20)</span>
          <Button disabled={picked.length === 0 || busy} onClick={draft}>
            {busy ? "Writing…" : "Draft emails"}
          </Button>
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted">
          No one matches these filters.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted">
              <tr>
                <th className="w-10 px-4 py-2">
                  <span className="sr-only">Select</span>
                </th>
                {["Name", "Role", "Company", "Stage", "Connection", "Score", "Email"].map((h) => (
                  <th key={h} className="px-4 py-2 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setOpenId(p.id)}
                  className="cursor-pointer border-b border-border last:border-0 hover:bg-black/5"
                >
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${p.name}`}
                      checked={picked.includes(p.id)}
                      onChange={() => toggle(p.id)}
                    />
                  </td>
                  <td className="px-4 py-3 font-medium">
                    <button
                      onClick={() => setOpenId(p.id)}
                      className="text-left underline-offset-2 hover:underline"
                    >
                      {p.name}
                    </button>
                  </td>
                  <td className="px-4 py-3">{p.title}</td>
                  <td className="px-4 py-3">{p.company.name}</td>
                  <td className="px-4 py-3">{p.company.stage}</td>
                  <td className="px-4 py-3">
                    <ul className="flex flex-wrap gap-1">
                      {p.reasons.map((r) => (
                        <li key={r.kind} className="rounded-full bg-black/5 px-2 py-0.5 text-xs">
                          {r.label}
                        </li>
                      ))}
                      {p.reasons.length === 0 && (
                        <li className="text-xs text-muted">No shared background</li>
                      )}
                    </ul>
                  </td>
                  <td className="px-4 py-3 font-medium tabular-nums">{p.score}</td>
                  <td className="px-4 py-3">
                    <EmailBadge status={p.email?.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {openId !== null && <PersonDrawer personId={openId} onClose={close} />}
    </>
  );
}
