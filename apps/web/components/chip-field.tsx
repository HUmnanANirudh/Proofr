"use client";

import { X } from "lucide-react";
import { useState } from "react";

export function ChipField({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setDraft("");
  };
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">
        {label}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          placeholder={placeholder ?? "Type and press Enter"}
          className="mt-1 block h-9 w-full rounded-md border border-border bg-white px-3 text-sm font-normal"
        />
      </label>
      <ul className="flex flex-wrap gap-2">
        {values.map((v) => (
          <li
            key={v}
            className="flex items-center gap-1 rounded-full bg-black/5 py-1 pl-3 pr-1 text-xs"
          >
            {v}
            <button
              aria-label={`Remove ${v}`}
              onClick={() => onChange(values.filter((x) => x !== v))}
              className="rounded-full p-1 hover:bg-black/10"
            >
              <X className="size-3" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
