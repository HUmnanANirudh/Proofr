import { useState } from "react";

export type Msg = { ok: boolean; text: string };

/** Busy flag plus a success/error message around an async action. Return a string to show it as success. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);
  const run = async (fn: () => Promise<string | void>) => {
    setBusy(true);
    setMsg(null);
    try {
      const text = await fn();
      if (text) setMsg({ ok: true, text });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  };
  return { busy, msg, setMsg, run };
}
