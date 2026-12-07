"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Chip } from "@/components/ui/page";
import { Field, Input, Select } from "@/components/ui/field";

export function ChipField({
  label,
  values,
  onChange,
  hint,
  options,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  hint?: string;
  /** With options, the field is a dropdown of choices instead of free text. */
  options?: string[];
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const v = draft.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setDraft("");
  };
  return (
    <div className="space-y-2">
      <Field label={label} hint={hint}>
        {options ? (
          <Select
            value=""
            onChange={(e) => e.target.value && onChange([...values, e.target.value])}
            className="w-full"
          >
            <option value="">Choose to add…</option>
            {options
              .filter((o) => !values.includes(o))
              .map((o) => (
                <option key={o}>{o}</option>
              ))}
          </Select>
        ) : (
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            onBlur={add}
          />
        )}
      </Field>
      {values.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {values.map((v) => (
            <li key={v} className="pop-in">
              <Chip className="inline-flex items-center gap-1 py-1 pl-3 pr-1.5">
                {v}
                <button
                  aria-label={`Remove ${v}`}
                  onClick={() => onChange(values.filter((x) => x !== v))}
                  className="rounded-full p-0.5 transition-colors hover:bg-foreground/10 active:scale-90"
                >
                  <X className="size-3" />
                </button>
              </Chip>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
