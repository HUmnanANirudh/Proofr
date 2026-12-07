"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";
import { useAction } from "@/lib/use-action";

type Result = { sent: number; failed: number; retried: number; cancelled: number };

export function SendDueButton() {
  const router = useRouter();
  const { busy, msg, run } = useAction();
  const send = () =>
    run(async () => {
      const r = await api<Result>("/dispatch", jsonInit("POST"));
      router.refresh();
      return `Sent ${r.sent}, retrying ${r.retried}, failed ${r.failed}, cancelled ${r.cancelled}.`;
    });
  return (
    <>
      <Button disabled={busy} onClick={send}>
        Send due now
      </Button>
      {msg && (
        <div className="basis-full">
          <Notice ok={msg.ok}>{msg.text}</Notice>
        </div>
      )}
    </>
  );
}
