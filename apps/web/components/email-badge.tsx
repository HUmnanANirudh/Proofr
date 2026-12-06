import { cn } from "@/lib/utils";

const STYLE = {
  valid: "bg-green-100 text-green-800",
  catch_all: "bg-amber-100 text-amber-800",
  invalid: "bg-red-100 text-red-800",
  unknown: "bg-black/5 text-muted",
} as const;

export function EmailBadge({ status }: { status: keyof typeof STYLE | undefined }) {
  const s = status ?? "unknown";
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-xs", STYLE[s])}>
      {status ? s.replace("_", " ") : "not checked"}
    </span>
  );
}
