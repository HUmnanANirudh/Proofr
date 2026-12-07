"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/page";
import { api } from "@/lib/api";
import { useAction } from "@/lib/use-action";

export function ResumeUpload() {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const { busy, msg, run } = useAction();
  const upload = (file: File | undefined) =>
    file &&
    run(async () => {
      const form = new FormData();
      form.append("file", file);
      form.append("label", label.trim() || file.name.replace(/\.pdf$/i, ""));
      await api("/profile/resumes", { method: "POST", body: form });
      setLabel("");
      if (input.current) input.current.value = "";
      router.refresh();
    });
  return (
    <>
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
      {msg && !msg.ok && <Notice ok={false}>{msg.text}</Notice>}
    </>
  );
}
