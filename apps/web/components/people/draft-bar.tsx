"use client";

import { useRouter } from "next/navigation";
import { useSelection } from "@/components/shared/selection";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";
import { useAction } from "@/lib/use-action";

/** "Write their emails" for whoever is ticked in the table. */
export function DraftBar() {
  const router = useRouter();
  const { picked } = useSelection();
  const { busy, msg, run } = useAction();
  const write = () =>
    run(async () => {
      await api("/compose/compose/batch", jsonInit("POST", { personIds: picked }));
      router.push("/review");
    });
  return (
    <span className="ml-auto flex flex-wrap items-center gap-3">
      <span className="tabular text-sm text-muted">
        {picked.length === 0 ? "Tick up to 20 people" : `${picked.length} chosen`}
      </span>
      <Button disabled={picked.length === 0 || busy} onClick={write}>
        {busy ? "Writing…" : "Write their emails"}
      </Button>
      {msg && !msg.ok && (
        <Notice ok={false}>
          We couldn&apos;t write the drafts ({msg.text}). Please try again.
        </Notice>
      )}
    </span>
  );
}
