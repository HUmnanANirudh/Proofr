import { STATUSES, type BoardCard, type Status } from "@coldmail/shared";
import { LABEL } from "@/components/tracker/labels";
import { Input, Select } from "@/components/ui/field";
import { Chip } from "@/components/ui/page";

type Patch = Partial<Pick<BoardCard, "status" | "note" | "followUpAt">>;

/** One draggable card. State lives in the board; this only renders and reports changes. */
export function TrackerCard({
  card,
  overdue,
  onPatch,
  onType,
}: {
  card: BoardCard;
  overdue: boolean;
  onPatch: (patch: Patch) => void;
  onType: (note: string) => void;
}) {
  return (
    <article
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", String(card.personId))}
      className="cursor-grab space-y-2 rounded-lg border border-border bg-surface p-3 text-sm active:cursor-grabbing"
    >
      <p className="font-medium">{card.name}</p>
      <p className="-mt-1.5 text-xs text-muted">{card.company}</p>
      <Select
        aria-label={`Status for ${card.name}`}
        className="h-8 w-full text-xs"
        value={card.status}
        onChange={(e) => onPatch({ status: e.target.value as Status })}
      >
        {STATUSES.map((k) => (
          <option key={k} value={k}>
            {LABEL[k]}
          </option>
        ))}
      </Select>
      <Input
        aria-label={`Note for ${card.name}`}
        placeholder="Add a note"
        className="h-8 text-xs"
        value={card.note ?? ""}
        onChange={(e) => onType(e.target.value)}
        onBlur={(e) => onPatch({ note: e.target.value })}
      />
      <div className="flex items-center gap-2">
        <Input
          aria-label={`Follow up with ${card.name} on`}
          type="date"
          className="h-8 flex-1 text-xs"
          value={card.followUpAt?.slice(0, 10) ?? ""}
          onChange={(e) => onPatch({ followUpAt: e.target.value || null })}
        />
        {overdue && <Chip className="bg-danger-soft text-danger">Overdue</Chip>}
      </div>
    </article>
  );
}
