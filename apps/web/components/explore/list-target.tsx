"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { ListSchema, type List } from "@coldmail/shared";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";
import { useAction, type Msg } from "@/lib/use-action";

type Target = {
  lists: List[];
  target: number;
  setTarget: (id: number) => void;
  msg: Msg | null;
  add: (personId: number, name: string) => void;
  create: (name: string) => Promise<void>;
  busy: boolean;
};
const Ctx = createContext<Target | null>(null);
const useTarget = () => useContext(Ctx)!;

/** The list that "Add to list" writes to, shared by the panel and every row's button. */
export function ListTargetProvider({
  lists,
  children,
}: {
  lists: List[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [target, setTarget] = useState(lists[0]?.id ?? 0);
  const { busy, msg, run } = useAction();
  const add = (personId: number, name: string) =>
    run(async () => {
      if (!target) throw new Error("Create a list first.");
      await api(`/match/lists/${target}/members`, jsonInit("POST", { personIds: [personId] }));
      router.refresh(); // the list counts come from the server
      return `Added ${name} to ${lists.find((l) => l.id === target)?.name}.`;
    });
  const create = (name: string) =>
    run(async () => {
      const made = ListSchema.parse(await api("/match/lists", jsonInit("POST", { name })));
      setTarget(made.id);
      router.refresh();
    });
  return (
    <Ctx.Provider value={{ lists, target, setTarget, msg, add, create, busy }}>
      {children}
    </Ctx.Provider>
  );
}

export function ListPanel() {
  const { lists, target, setTarget, create, msg, busy } = useTarget();
  const [name, setName] = useState("");
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3 text-sm">
        <span className="font-medium">Add to</span>
        <Select
          aria-label="List"
          value={target}
          onChange={(e) => setTarget(Number(e.target.value))}
          disabled={lists.length === 0}
        >
          {lists.length === 0 && <option value={0}>No lists yet</option>}
          {lists.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} ({l.count})
            </option>
          ))}
        </Select>
        <Input
          aria-label="New list name"
          placeholder="New list name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-48"
        />
        <Button
          size="sm"
          variant="outline"
          disabled={!name.trim() || busy}
          onClick={() => create(name.trim()).then(() => setName(""))}
        >
          Create list
        </Button>
      </div>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
    </>
  );
}

export function AddToListButton({ personId, name }: { personId: number; name: string }) {
  const { add, busy } = useTarget();
  return (
    <Button size="sm" variant="outline" disabled={busy} onClick={() => add(personId, name)}>
      Add to list
    </Button>
  );
}
