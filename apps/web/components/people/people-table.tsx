import Link from "next/link";
import type { RankedPerson } from "@proofr/shared";
import { EmailBadge } from "@/components/shared/email-badge";
import { SelectBox } from "@/components/shared/selection";
import { Chip } from "@/components/ui/page";
import { withParams, type Params } from "@/lib/search-params";

const COLUMNS = ["Name", "Company", "Why you two", "Match", "Email"];

export function PeopleTable({ rows, params }: { rows: RankedPerson[]; params: Params }) {
  return (
    <div className="overflow-x-auto rounded-lg bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border text-xs text-muted">
          <tr>
            <th className="w-10 px-4 py-3">
              <span className="sr-only">Choose</span>
            </th>
            {COLUMNS.map((h) => (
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
              className="border-b border-border last:border-0 transition-colors duration-150 hover:bg-surface"
            >
              <td className="px-4 py-3 align-top">
                <SelectBox id={p.id} label={`Choose ${p.name}`} />
              </td>
              <td className="px-4 py-3 align-top">
                <Link
                  href={withParams("/people", params, { person: String(p.id) })}
                  scroll={false}
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  {p.name}
                </Link>
                <p className="text-muted">{p.title}</p>
              </td>
              <td className="px-4 py-3 align-top">
                {p.company.name}
                <p className="text-muted">
                  {[p.company.stage, p.company.city].filter(Boolean).join(" · ")}
                </p>
              </td>
              <td className="px-4 py-3 align-top">
                <ul className="flex min-w-64 max-w-xs flex-wrap gap-1.5">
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
  );
}
