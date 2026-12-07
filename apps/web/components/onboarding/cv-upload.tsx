"use client";

import { FileUp, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { UserProfileSchema, type UserProfile } from "@proofr/shared";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";
import { useAction } from "@/lib/use-action";

const MAX_BYTES = 5 * 1024 * 1024;

/** Pick a CV, read it into a profile with simple rules, and hand the result to the form. */
export function CvUpload({
  answers,
  onRead,
}: {
  answers: Pick<UserProfile, "hometown" | "interests" | "targetRoles" | "sectors">;
  onRead: (profile: UserProfile) => void;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState("");
  const { busy, msg, run } = useAction();

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (f.type !== "application/pdf")
      return setProblem("That doesn't look like a PDF. Export your CV as a PDF and try again.");
    if (f.size > MAX_BYTES) return setProblem("That PDF is over 5 MB. Try a smaller export.");
    setProblem("");
    setFile(f);
  };
  const read = () =>
    run(async () => {
      const form = new FormData();
      form.append("file", file!);
      const { text } = await api<{ text: string }>("/profile/profile/parse", {
        method: "POST",
        body: form,
      });
      const data = await api("/profile/profile/extract", jsonInit("POST", { text, answers }));
      onRead(UserProfileSchema.parse(data));
      router.refresh(); // the CV was added to the resume library
      return "We read your CV with simple rules, so some things may be missing. Please fill in the gaps.";
    });

  const keep = () =>
    run(async () => {
      const form = new FormData();
      form.append("file", file!);
      form.append("label", file!.name.replace(/\.pdf$/i, ""));
      await api("/profile/resumes", { method: "POST", body: form });
      setFile(null);
      router.refresh();
      return "Added to your resumes.";
    });

  return (
    <div className="space-y-3">
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files[0]);
        }}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-border bg-surface p-8 text-center transition-colors hover:border-primary/50 focus-within:border-primary"
      >
        <FileUp className="size-6 text-primary" />
        <span className="font-medium">
          {file ? file.name : "Drop your CV here, or click to choose"}
        </span>
        <span className="text-sm text-muted">
          PDF, up to 5 MB. It stays on your machine and in your own database.
        </span>
        <input
          type="file"
          accept="application/pdf"
          className="sr-only"
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button disabled={!file || busy} onClick={read}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? "Working…" : "Read my CV"}
        </Button>
        <Button variant="outline" disabled={!file || busy} onClick={keep}>
          Only add to my resumes
        </Button>
      </div>
      {(problem || msg) && (
        <Notice ok={!problem && !!msg?.ok}>
          {problem ||
            (msg?.ok
              ? msg.text
              : `We couldn't read that CV (${msg?.text}). You can still add the details by hand.`)}
        </Notice>
      )}
    </div>
  );
}
