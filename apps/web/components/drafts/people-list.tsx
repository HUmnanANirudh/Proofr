import type { Draft, PersonListItem } from "@coldmail/shared";
import { cn } from "@/lib/utils";

/** A scrolling strip on phones, a vertical list from lg up. */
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
    <ul
      aria-label="People with drafts"
      className="flex gap-2 overflow-x-auto pb-1 text-sm lg:block lg:max-h-[70vh] lg:divide-y lg:divide-border lg:self-start lg:overflow-y-auto lg:rounded-xl lg:border lg:border-border lg:bg-surface lg:pb-0"
    >
      {people.map((p) => (
        <li key={p.id} className="shrink-0">
          <button
            onClick={() => onSelect(p.id)}
            aria-current={p.id === activeId}
            className={cn(
              "flex w-44 flex-col rounded-lg bg-surface px-4 py-3 text-left transition-colors hover:bg-foreground/5 lg:w-full lg:rounded-none lg:border-0",
              p.id === activeId && "border-primary/40 bg-primary-soft",
            )}
          >
            <span className="truncate font-medium">{p.name}</span>
            <span className="truncate text-xs text-muted">
              {p.company.name}
              {drafts[p.id]?.edited && " · edited by you"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
