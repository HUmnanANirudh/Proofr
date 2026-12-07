import type { PersonListItem } from "@coldmail/shared";
import { AddToListButton } from "@/components/explore/list-target";
import { EmailBadge } from "@/components/shared/email-badge";
import { Chip } from "@/components/ui/page";

export function ExploreList({ items }: { items: PersonListItem[] }) {
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-surface text-sm">
      {items.map((p) => (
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
          <AddToListButton personId={p.id} name={p.name} />
        </li>
      ))}
    </ul>
  );
}
