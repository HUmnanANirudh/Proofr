import type { Draft, PersonListItem } from "@coldmail/shared";
import { cn } from "@/lib/utils";

export function PeopleList({
  people,
  drafts,
  activeId,
  onSelect,
}: {
  people: PersonListItem[];
  drafts: Record<number, Draft>;
  activeId: number | undefined;
  onSelect: (id: number) => void;
}) {
  return (
    <ul className="max-h-[70vh] divide-y divide-border overflow-y-auto rounded-xl border border-border bg-surface text-sm">
      {people.map((p) => (
        <li key={p.id}>
          <button
            onClick={() => onSelect(p.id)}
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
  );
}
