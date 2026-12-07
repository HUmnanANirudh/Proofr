"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext } from "react";
import { z } from "zod";
import { SelectionProvider, useSelection } from "@/components/shared/selection";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";
import { useAction, type Msg } from "@/lib/use-action";

const Outcome = z.object({
  approved: z.number(),
  rejected: z.number(),
  skipped: z.array(z.string()),
});
type Act = (ids: number[], action: "approve" | "reject") => void;
const Ctx = createContext<{ act: Act; busy: boolean; msg: Msg | null }>(null!);

function Acting({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { set } = useSelection();
  const { busy, msg, run } = useAction();
  const act: Act = (ids, action) =>
    ids.length > 0 &&
    void run(async () => {
      const out = Outcome.parse(await api("/admin/review", jsonInit("POST", { ids, action })));
      set([]);
      router.refresh();
      const done = action === "approve" ? `Approved ${out.approved}` : `Rejected ${out.rejected}`;
      return `${done}.${out.skipped.length ? ` Skipped: ${out.skipped.join("; ")}` : ""}`;
    });
  return <Ctx.Provider value={{ act, busy, msg }}>{children}</Ctx.Provider>;
}

/** Selection plus approve/reject, shared by the bar and every row; the list itself stays on the server. */
export function ReviewProvider({ children }: { children: React.ReactNode }) {
  return (
    <SelectionProvider>
      <Acting>{children}</Acting>
    </SelectionProvider>
  );
}

export function ReviewBar({ allIds }: { allIds: number[] }) {
  const { picked, set } = useSelection();
  const { act, busy, msg } = useContext(Ctx);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={busy || picked.length === 0} onClick={() => act(picked, "approve")}>
          Approve {picked.length || ""}
        </Button>
        <Button
          variant="outline"
          disabled={busy || picked.length === 0}
          onClick={() => act(picked, "reject")}
        >
          Reject {picked.length || ""}
        </Button>
        <Button variant="ghost" onClick={() => set(allIds)}>
          Select all
        </Button>
      </div>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
    </>
  );
}

export function RowActions({ id }: { id: number }) {
  const { act, busy } = useContext(Ctx);
  return (
    <>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => act([id], "approve")}>
        Approve
      </Button>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => act([id], "reject")}>
        Reject
      </Button>
    </>
  );
}
