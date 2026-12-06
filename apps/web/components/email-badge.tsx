import { cn } from "@/lib/utils";

const LOOK = {
  valid: ["Verified", "bg-success-soft text-success"],
  catch_all: ["Probably works", "bg-warn-soft text-warn"],
  invalid: ["Won't deliver", "bg-danger-soft text-danger"],
  unknown: ["Best guess", "bg-foreground/5 text-muted"],
} as const;

export function EmailBadge({ status }: { status: keyof typeof LOOK | undefined }) {
  const [label, style] = LOOK[status ?? "unknown"];
  return (
    <span
      className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs", style)}
    >
      {status ? label : "Not checked"}
    </span>
  );
}
