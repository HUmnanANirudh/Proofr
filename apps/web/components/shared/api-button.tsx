"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, jsonInit } from "@/lib/api";
import { useAction } from "@/lib/use-action";

type Props = Omit<React.ComponentProps<typeof Button>, "onClick" | "children"> & {
  path: string;
  method?: string;
  body?: unknown;
  /** "refresh" re-renders the server page in place; a path navigates there. */
  then?: "refresh" | (string & {});
  pending?: string;
  children: React.ReactNode;
};

/** One mutation call from a server-rendered page: call the API, then refresh or navigate. */
export function ApiButton({
  path,
  method = "POST",
  body,
  then = "refresh",
  pending,
  children,
  ...button
}: Props) {
  const router = useRouter();
  const { busy, msg, run } = useAction();
  const click = () =>
    run(async () => {
      await api(path, jsonInit(method, body));
      if (then === "refresh") router.refresh();
      else router.push(then);
    });
  return (
    <>
      <Button {...button} disabled={busy || button.disabled} onClick={click}>
        {busy && pending ? pending : children}
      </Button>
      {msg && !msg.ok && (
        <span role="alert" className="text-xs text-danger">
          {msg.text}
        </span>
      )}
    </>
  );
}
