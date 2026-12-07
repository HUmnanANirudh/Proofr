import { ShieldCheck } from "lucide-react";

// SAFE_MODE defaults to on; only an explicit "false" turns the banner off.
export function SafeModeBanner() {
  if (process.env.SAFE_MODE === "false") return null;
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-primary px-4 py-2 text-center text-sm text-primary-foreground"
    >
      <ShieldCheck className="size-4 shrink-0" />
      <span>
        <strong className="font-semibold">Safe mode is on.</strong> Every email goes to your own
        test address, never to a founder.
      </span>
    </div>
  );
}
