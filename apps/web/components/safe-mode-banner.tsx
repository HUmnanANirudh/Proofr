import { ShieldAlert } from "lucide-react";

// SAFE_MODE defaults to on; only an explicit "false" turns the banner off.
export function SafeModeBanner() {
  if (process.env.SAFE_MODE === "false") return null;
  return (
    <div
      role="status"
      className="flex items-center gap-2 bg-amber-100 px-4 py-2 text-sm text-amber-900"
    >
      <ShieldAlert className="size-4" />
      SAFE MODE: every email is sent to your test address, never to a real founder.
    </div>
  );
}
