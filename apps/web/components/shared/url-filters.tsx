"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Input, Select } from "@/components/ui/field";

/** Filters live in the URL, so the server page renders the result and links stay shareable. */
function useSetParam() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return {
    get: (name: string) => params.get(name) ?? "",
    set: (name: string, value: string) => {
      const next = new URLSearchParams(params);
      if (value) next.set(name, value);
      else next.delete(name);
      next.delete("page");
      next.delete("person");
      router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false });
    },
  };
}

export function UrlSelect({
  name,
  all,
  options,
}: {
  name: string;
  all: string;
  options: string[];
}) {
  const { get, set } = useSetParam();
  return (
    <Select aria-label={all} value={get(name)} onChange={(e) => set(name, e.target.value)}>
      <option value="">{all}</option>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </Select>
  );
}

export function UrlCheckbox({ name, label }: { name: string; label: string }) {
  const { get, set } = useSetParam();
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={get(name) === "true"}
        onChange={(e) => set(name, e.target.checked ? "true" : "")}
      />
      {label}
    </label>
  );
}

export function UrlSearch({ name, placeholder }: { name: string; placeholder: string }) {
  const { get, set } = useSetParam();
  const [text, setText] = useState(get(name));
  useEffect(() => {
    if (text === get(name)) return;
    const t = setTimeout(() => set(name, text.trim()), 300); // wait for the typing to settle
    return () => clearTimeout(t);
  });
  return (
    <Input
      aria-label={placeholder}
      placeholder={placeholder}
      value={text}
      onChange={(e) => setText(e.target.value)}
      className="w-64"
    />
  );
}
