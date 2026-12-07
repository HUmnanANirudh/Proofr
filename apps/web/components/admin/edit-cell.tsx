"use client";

import { useRouter } from "next/navigation";
import { useAction } from "@/lib/use-action";
import { api, jsonInit } from "@/lib/api";

/** An in-place text edit that saves on blur and re-renders the server table. */
export function EditCell({
  table,
  id,
  column,
  value,
}: {
  table: string;
  id: number;
  column: string;
  value: string;
}) {
  const router = useRouter();
  const { msg, run } = useAction();
  return (
    <>
      <input
        key={value}
        aria-label={`${column} of row ${id}`}
        defaultValue={value}
        onBlur={(e) =>
          e.target.value !== value &&
          void run(async () => {
            await api(
              `/admin/data/${table}`,
              jsonInit("PATCH", { id, column, value: e.target.value }),
            );
            router.refresh();
          })
        }
        className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 hover:border-border focus:border-primary"
      />
      {msg && !msg.ok && (
        <span role="alert" className="text-xs text-danger">
          {msg.text}
        </span>
      )}
    </>
  );
}
