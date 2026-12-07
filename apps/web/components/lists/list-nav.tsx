import Link from "next/link";
import type { List } from "@coldmail/shared";
import { cn } from "@/lib/utils";

export function ListNav({ lists, openId }: { lists: List[]; openId?: number }) {
  return (
    <ul className="divide-y divide-border self-start rounded-xl border border-border bg-surface text-sm">
      {lists.map((l) => (
        <li key={l.id}>
          <Link
            href={`/lists?list=${l.id}`}
            aria-current={l.id === openId}
            className={cn(
              "flex w-full justify-between px-4 py-3 hover:bg-foreground/5",
              l.id === openId && "bg-primary-soft font-medium",
            )}
          >
            {l.name}
            <span className="tabular text-muted">{l.count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
