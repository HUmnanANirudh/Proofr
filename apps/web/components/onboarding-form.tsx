"use client";

import Link from "next/link";
import { FileUp } from "lucide-react";
import { useState } from "react";
import { ChipField } from "@/components/chip-field";
import { Button } from "@/components/ui/button";

const READ_CATEGORIES = ["Education", "Companies", "Skills"] as const;

export function OnboardingForm() {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [hometown, setHometown] = useState("");
  const [answers, setAnswers] = useState({ interests: [] as string[], roles: [] as string[], sectors: [] as string[] });
  const [read, setRead] = useState<Record<string, string[]>>({ Education: [], Companies: [], Skills: [] });

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (f.type !== "application/pdf") return setError("Please choose a PDF.");
    if (f.size > 5 * 1024 * 1024) return setError("The PDF must be under 5 MB.");
    setError("");
    setFile(f);
  };

  return (
    <div className="grid max-w-5xl gap-8 lg:grid-cols-2">
      <div className="space-y-6">
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}
          className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-border bg-white p-8 text-center text-sm"
        >
          <FileUp className="size-6 text-muted" />
          <span className="font-medium">{file ? file.name : "Drop your CV here, or click to choose"}</span>
          <span className="text-muted">PDF, up to 5 MB</span>
          <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <label className="block text-sm font-medium">
          Hometown
          <input value={hometown} onChange={(e) => setHometown(e.target.value)} className="mt-1 block h-9 w-full rounded-md border border-border bg-white px-3 text-sm font-normal" />
        </label>
        <ChipField label="Interests" values={answers.interests} onChange={(interests) => setAnswers({ ...answers, interests })} />
        <ChipField label="Roles you want" values={answers.roles} onChange={(roles) => setAnswers({ ...answers, roles })} />
        <ChipField label="Preferred sectors" values={answers.sectors} onChange={(sectors) => setAnswers({ ...answers, sectors })} />
      </div>

      <aside className="space-y-4 rounded-lg border border-border bg-white p-6">
        <h2 className="font-semibold">What we read</h2>
        <p className="text-sm text-muted">
          {file ? "Reading your CV arrives in the next stage. For now, add the facts yourself." : "Upload a CV, or add facts by hand. Everything here stays editable."}
        </p>
        {READ_CATEGORIES.map((c) => (
          <ChipField key={c} label={c} values={read[c] ?? []} onChange={(v) => setRead({ ...read, [c]: v })} />
        ))}
        <Button asChild className="w-full">
          <Link href="/people">Find people</Link>
        </Button>
      </aside>
    </div>
  );
}
