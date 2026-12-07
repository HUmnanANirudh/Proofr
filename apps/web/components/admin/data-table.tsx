import { EditCell } from "@/components/admin/edit-cell";

type Data = { columns: string[]; editable: string[]; rows: Record<string, unknown>[] };

export function DataTable({ table, data }: { table: string; data: Data }) {
  const text = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted">
          <tr>
            {data.columns.map((c) => (
              <th key={c} className="whitespace-nowrap px-3 py-2 font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={String(r.id)} className="border-t border-border">
              {data.columns.map((c) => (
                <td key={c} className="max-w-64 px-3 py-1.5">
                  {data.editable.includes(c) ? (
                    <EditCell table={table} id={Number(r.id)} column={c} value={text(r[c])} />
                  ) : (
                    <span className="block truncate text-muted">{text(r[c])}</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
