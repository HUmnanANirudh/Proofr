/** RFC 4180 CSV. Cells starting with = + - @ get a leading quote so a spreadsheet won't run them as formulas. */
export function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const cell = (v: unknown) => {
    let s =
      v === null || v === undefined
        ? ""
        : Array.isArray(v) || typeof v === "object"
          ? JSON.stringify(v)
          : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return (
    [columns.join(","), ...rows.map((r) => columns.map((c) => cell(r[c])).join(","))].join("\n") +
    "\n"
  );
}
