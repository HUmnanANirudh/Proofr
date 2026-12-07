import type { Tone } from "@coldmail/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";

const TONES: [Tone, string][] = [
  ["warm", "Warm"],
  ["direct", "Direct"],
  ["brief", "Brief"],
];

export type Busy = "" | "save" | "rewrite" | "schedule" | "send";

export function DraftActions({
  busy,
  tone,
  onTone,
  onSave,
  onRewrite,
  onScheduleThis,
  onScheduleAll,
  onSend,
}: {
  busy: Busy;
  tone: Tone;
  onTone: (t: Tone) => void;
  onSave: () => void;
  onRewrite: () => void;
  onScheduleThis: () => void;
  onScheduleAll: () => void;
  onSend: () => void;
}) {
  const off = busy !== "";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" disabled={off} onClick={onSave}>
        {busy === "save" ? "Saving…" : "Save changes"}
      </Button>
      <Select aria-label="Tone" value={tone} onChange={(e) => onTone(e.target.value as Tone)}>
        {TONES.map(([t, label]) => (
          <option key={t} value={t}>
            {label}
          </option>
        ))}
      </Select>
      <Button variant="outline" disabled={off} onClick={onRewrite}>
        {busy === "rewrite" ? "Writing…" : "Rewrite"}
      </Button>
      <Button variant="outline" disabled={off} onClick={onScheduleThis}>
        {busy === "schedule" ? "Scheduling…" : "Schedule this"}
      </Button>
      <Button variant="outline" disabled={off} onClick={onScheduleAll}>
        Schedule all
      </Button>
      <Button className="ml-auto" disabled={off} onClick={onSend}>
        {busy === "send" ? "Sending…" : "Send me a test"}
      </Button>
    </div>
  );
}
