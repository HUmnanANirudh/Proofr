import type { Status } from "./score";

export type Row = { status: Status; provider: string; smtp: boolean };
export type Truth = { total: number; correct: number };

const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(1)}%` : "n/a");

export function report(rows: Row[], smtpAvailable: boolean, truth?: Truth): string {
  const by = (f: (r: Row) => string) =>
    rows.reduce<Record<string, number>>((m, r) => ({ ...m, [f(r)]: (m[f(r)] ?? 0) + 1 }), {});
  const statuses = by((r) => r.status);
  const providers = by((r) => r.provider);
  const verified = rows.filter((r) => r.smtp).length;
  const lines = [
    "# Email verification report",
    "",
    `People checked: **${rows.length}**. SMTP probing: **${smtpAvailable ? "available" : "NOT available (outbound port 25 blocked here)"}**; addresses verified over SMTP: **${verified}**.`,
    "",
    "## Status",
    "| Status | Count | Share |",
    "|---|---|---|",
    ...(["valid", "catch_all", "invalid", "unknown"] as const).map(
      (s) => `| ${s} | ${statuses[s] ?? 0} | ${pct(statuses[s] ?? 0, rows.length)} |`,
    ),
    "",
    "## By mail provider",
    "| Provider | People | Verified over SMTP |",
    "|---|---|---|",
    ...Object.entries(providers).map(
      ([p, n]) => `| ${p} | ${n} | ${rows.filter((r) => r.provider === p && r.smtp).length} |`,
    ),
  ];
  if (truth)
    lines.push(
      "",
      "## Ground truth",
      `Top candidate matched the published address for **${truth.correct} of ${truth.total}** (${pct(truth.correct, truth.total)}).`,
    );
  if (!smtpAvailable)
    lines.push(
      "",
      "> Without SMTP the statuses above are format-frequency guesses (`unknown`), not verification. Run from a host with port 25 open to get real results.",
    );
  return lines.join("\n") + "\n";
}
