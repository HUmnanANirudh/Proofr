import { useState } from "react";
import type { Tone } from "@coldmail/shared";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";

const TONES: [Tone, string][] = [
  ["warm", "Warm"],
  ["direct", "Direct"],
  ["brief", "Brief"],
];

export type Busy = "" | "save" | "rewrite" | "schedule" | "send";

type Props = {
  busy: Busy;
  tone: Tone;
  edited: boolean;
  draftCount: number;
  onTone: (t: Tone) => void;
  onSave: () => void;
  onRewrite: () => void;
  onScheduleThis: () => void;
  onScheduleAll: () => void;
  onSend: () => void;
};

export function DraftActions(p: Props) {
  const off = p.busy !== "";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" disabled={off} onClick={p.onSave}>
        {p.busy === "save" ? "Saving…" : "Save changes"}
      </Button>
      <Rewrite {...p} />
      <Button variant="outline" disabled={off} onClick={p.onScheduleThis}>
        {p.busy === "schedule" ? "Scheduling…" : "Schedule this"}
      </Button>
      {p.draftCount > 1 && (
        <Button variant="outline" disabled={off} onClick={p.onScheduleAll}>
          Schedule all {p.draftCount}
        </Button>
      )}
      <Button className="w-full sm:ml-auto sm:w-auto" disabled={off} onClick={p.onSend}>
        {p.busy === "send" ? "Sending…" : "Send me a test"}
      </Button>
    </div>
  );
}

/** Tone and Rewrite as one control. Rewriting throws away the user's edits, so it asks first. */
function Rewrite({ busy, tone, edited, onTone, onRewrite }: Props) {
  const [asking, setAsking] = useState(false);
  if (asking)
    return (
      <div
        role="group"
        aria-label="Replace your edits?"
        className="flex items-center gap-2 rounded-lg border border-warn/40 bg-warn-soft px-3 py-1 text-sm text-warn"
      >
        Replace your edits?
        <Button
          size="sm"
          onClick={() => {
            setAsking(false);
            onRewrite();
          }}
        >
          Replace
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>
          Keep mine
        </Button>
      </div>
    );
  return (
    <div
      role="group"
      aria-label="Rewrite in a tone"
      className="flex items-center rounded-lg bg-surface"
    >
      <Select
        aria-label="Tone"
        className="h-9 border-0 bg-transparent"
        value={tone}
        onChange={(e) => onTone(e.target.value as Tone)}
      >
        {TONES.map(([t, label]) => (
          <option key={t} value={t}>
            {label}
          </option>
        ))}
      </Select>
      <Button
        variant="ghost"
        className="h-9 rounded-l-none border-l border-border"
        disabled={busy !== ""}
        onClick={() => (edited ? setAsking(true) : onRewrite())}
      >
        {busy === "rewrite" ? "Writing…" : "Rewrite"}
      </Button>
    </div>
  );
}
