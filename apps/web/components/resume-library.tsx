"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ResumeSchema, type Resume } from "@coldmail/shared";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Chip, EmptyState, Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";

const List = z.array(ResumeSchema);
export const RESUMES_CHANGED = "resumes-changed";

/** Several named PDFs, one default. Files stay on this machine (D-025). */
export function ResumeLibrary() {
  const [list, setList] = useState<Resume[] | null>(null);
  const [label, setLabel] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setList(List.parse(await api("/profile/resumes")));
    } catch (e) {
      setList([]);
      setMsg({ ok: false, text: (e as Error).message });
    }
  }, []);
  useEffect(() => {
    void load();
    window.addEventListener(RESUMES_CHANGED, load);
    return () => window.removeEventListener(RESUMES_CHANGED, load);
  }, [load]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  };

  const upload = (file: File | undefined) =>
    file &&
    run(async () => {
      const form = new FormData();
      form.append("file", file);
      form.append("label", label.trim() || file.name.replace(/\.pdf$/i, ""));
      await api("/profile/resumes", { method: "POST", body: form });
      setLabel("");
      if (input.current) input.current.value = "";
      await load();
    });
  const makeDefault = (id: string) =>
    run(async () =>
      setList(List.parse(await api(`/profile/resumes/${id}/default`, jsonInit("PUT")))),
    );
  const remove = (id: string) =>
    run(async () => setList(List.parse(await api(`/profile/resumes/${id}`, jsonInit("DELETE")))));

  return (
    <section className="mt-10 max-w-2xl space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Your resumes</h2>
        <p className="text-sm text-muted">
          Keep a version per kind of role. The default is attached to your emails unless a draft
          says otherwise.
        </p>
      </div>
      {list?.length === 0 && (
        <EmptyState title="No resumes yet">Reading your CV above adds it here too.</EmptyState>
      )}
      {list && list.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface text-sm">
          {list.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1 truncate font-medium">{r.label}</span>
              {r.isDefault ? (
                <Chip tone="accent">Default</Chip>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => makeDefault(r.id)}
                >
                  Make default
                </Button>
              )}
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => remove(r.id)}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Resume name"
          placeholder="Name, e.g. Backend roles"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className="w-64"
        />
        <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? "Working…" : "Upload a PDF"}
        </Button>
        <input
          ref={input}
          type="file"
          accept="application/pdf"
          className="sr-only"
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </div>
      {msg && <Notice ok={msg.ok}>{msg.text}</Notice>}
    </section>
  );
}
