import type { Deliverability } from "@coldmail/shared";
import { cn } from "@/lib/utils";

type Content = { subject: string; body: string };

export function Preview({ subject, body }: Content) {
  return (
    <div className="space-y-1.5">
      <h3 className="text-sm font-semibold">Preview with real values</h3>
      <div className="rounded-lg bg-surface px-4 py-3 text-sm">
        <p className="font-medium">{subject}</p>
        <p className="mt-2 whitespace-pre-wrap leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

export function CheckPanel({ result }: { result: Deliverability }) {
  const tone =
    result.score >= 85 ? "text-success" : result.score >= 60 ? "text-warn" : "text-danger";
  return (
    <section aria-label="Deliverability check" className="space-y-2">
      <h3 className="text-sm font-semibold">
        Deliverability <span className={cn("tabular-nums", tone)}>{result.score}/100</span>
      </h3>
      <ul className="grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
        {result.checks.map((c) => (
          <li key={c.id} className={c.ok ? "text-muted" : "text-foreground"}>
            <span aria-hidden>{c.ok ? "✓ " : "✗ "}</span>
            <span className="sr-only">{c.ok ? "Passed: " : "Fix: "}</span>
            {c.ok ? passed[c.id] : c.message}
          </li>
        ))}
      </ul>
    </section>
  );
}

const passed: Record<string, string> = {
  length: "Good length",
  subject: "Subject is short and calm",
  links: "Links are fine",
  attachment: "No attachment",
  spam: "No spam-like words",
  personal: "Personal: first name and a shared fact",
  "opt-out": "Polite opt-out present",
  tags: "All merge tags filled",
};
