"use client";

import { createContext, useContext, useState } from "react";

type Selection = {
  picked: number[];
  toggle: (id: number) => void;
  set: (ids: number[]) => void;
  max: number;
};
const Ctx = createContext<Selection | null>(null);

/** Which rows are ticked. Rows and the action bar can be server components around these leaves. */
export function SelectionProvider({
  max = Infinity,
  children,
}: {
  max?: number;
  children: React.ReactNode;
}) {
  const [picked, setPicked] = useState<number[]>([]);
  const toggle = (id: number) =>
    setPicked((p) =>
      p.includes(id) ? p.filter((x) => x !== id) : p.length < max ? [...p, id] : p,
    );
  return <Ctx.Provider value={{ picked, toggle, set: setPicked, max }}>{children}</Ctx.Provider>;
}

export function useSelection() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSelection needs a SelectionProvider");
  return s;
}

export function SelectBox({ id, label }: { id: number; label: string }) {
  const { picked, toggle } = useSelection();
  return (
    <input
      type="checkbox"
      className="size-4"
      aria-label={label}
      checked={picked.includes(id)}
      onChange={() => toggle(id)}
    />
  );
}
