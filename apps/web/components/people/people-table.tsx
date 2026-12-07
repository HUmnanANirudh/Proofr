"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type { RankedPerson } from "@coldmail/shared";
import { EmailBadge } from "@/components/email-badge";
import { PersonDrawer } from "@/components/person-drawer";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Chip, EmptyState, Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";

const FILTERS = [
  ["sector", "All sectors"],
  ["stage", "All stages"],
  ["city", "All cities"],
] as const;
const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x))].sort();

export function PeopleTable({ people }: { people: RankedPerson[] }) {
  const router = useRouter();
  const [f, setF] = useState({ sector: "", stage: "", city: "" });
  const [openId, setOpenId] = useState<number | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = useCallback(() => setOpenId(null), []);

  const options = useMemo(
    () => ({
      sector: uniq(people.map((p) => p.company.sector)),
      stage: uniq(people.map((p) => p.company.stage)),
      city: uniq(people.map((p) => p.company.city)),
    }),
    [people],
  );
  const rows = people.filter((p) => FILTERS.every(([k]) => !f[k] || p.company[k] === f[k]));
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
      await api("/compose/compose/batch", jsonInit("POST", { personIds: picked }));
      router.push("/review");
    } catch (e) {
      setError(`We couldn't write the drafts (${(e as Error).message}). Please try again.`);
      setBusy(false);
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {FILTERS.map(([k, all]) => (
          <Select
            key={k}
            aria-label={`Filter by ${k}`}
            value={f[k]}
            onChange={(e) => setF({ ...f, [k]: e.target.value })}
          >
            <option value="">{all}</option>
            {options[k].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </Select>
        ))}
        <span className="ml-auto flex items-center gap-3">
          <span className="tabular text-sm text-muted">
            {picked.length === 0 ? "Tick up to 20 people" : `${picked.length} chosen`}
          </span>
          <Button disabled={picked.length === 0 || busy} onClick={draft}>
            {busy ? "Writing…" : "Write their emails"}
          </Button>
        </span>
      </div>
      {error && (
        <div className="mb-4">
          <Notice ok={false}>{error}</Notice>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState title="No one matches those filters">
          Try clearing a filter to see everyone again.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                <th className="w-10 px-4 py-3">
                  <span className="sr-only">Choose</span>
                </th>
                {["Name", "Company", "Why you two", "Match", "Email"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-border last:border-0 hover:bg-foreground/[0.03]"
                >
                  <td className="px-4 py-3 align-top">
                    <input
                      type="checkbox"
                      className="size-4"
                      aria-label={`Choose ${p.name}`}
                      checked={picked.includes(p.id)}
                      onChange={() => toggle(p.id)}
                    />
                  </td>
                  <td className="px-4 py-3 align-top">
                    <button
                      onClick={() => setOpenId(p.id)}
                      className="text-left font-medium text-primary underline-offset-2 hover:underline"
                    >
                      {p.name}
                    </button>
                    <p className="text-muted">{p.title}</p>
                  </td>
                  <td className="px-4 py-3 align-top">
                    {p.company.name}
                    <p className="text-muted">
                      {[p.company.stage, p.company.city].filter(Boolean).join(" · ")}
                    </p>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <ul className="flex max-w-xs flex-wrap gap-1.5">
                      {p.reasons.map((r) => (
                        <li key={r.kind}>
                          <Chip tone="accent">{r.label}</Chip>
                        </li>
                      ))}
                      {p.reasons.length === 0 && (
                        <li className="text-xs text-muted">Nothing in common yet</li>
                      )}
                    </ul>
                  </td>
                  <td className="tabular px-4 py-3 align-top font-semibold">{p.score}</td>
                  <td className="px-4 py-3 align-top">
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
