"use client";

import { FileUp, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { UserProfileSchema, type UserProfile } from "@coldmail/shared";
import { ChipField } from "@/components/chip-field";
import { Button } from "@/components/ui/button";

const EMPTY: UserProfile = UserProfileSchema.parse({});

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/profile${path}`, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
  return body as T;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export function OnboardingForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [profile, setProfile] = useState<UserProfile>(EMPTY);
  const [busy, setBusy] = useState<"" | "reading" | "saving">("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    api("/profile")
      .then((p) => setProfile(UserProfileSchema.parse(p)))
      .catch(() => {}); // no saved profile yet: start empty
  }, []);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (f.type !== "application/pdf") return setError("Please choose a PDF.");
    if (f.size > 5 * 1024 * 1024) return setError("The PDF must be under 5 MB.");
    setError("");
    setFile(f);
  };

  const read = async () => {
    if (!file) return;
    setBusy("reading");
    setError("");
    setNote("");
    try {
      const form = new FormData();
      form.append("file", file);
      const { text } = await api<{ text: string }>("/profile/parse", {
        method: "POST",
        body: form,
      });
      const res = await fetch(
        "/api/profile/profile/extract",
        json("POST", {
          text,
          answers: {
            hometown: profile.hometown,
            interests: profile.interests,
            targetRoles: profile.targetRoles,
            sectors: profile.sectors,
          },
        }),
      );
      if (!res.ok)
        throw new Error(((await res.json()) as { error?: string }).error ?? `HTTP ${res.status}`);
      setNote(
        res.headers.get("x-used-llm") === "true"
          ? "Read with the AI model. Please check it."
          : "Read with simple rules (no AI model). Please check and complete it.",
      );
      setProfile(UserProfileSchema.parse(await res.json()));
    } catch (e) {
      setError(`Couldn't read that CV: ${(e as Error).message}`);
    } finally {
      setBusy("");
    }
  };

  const save = async () => {
    setBusy("saving");
    setError("");
    try {
      await api("/profile", json("PUT", profile));
      router.push("/people");
    } catch (e) {
      setError(`Couldn't save: ${(e as Error).message}`);
      setBusy("");
    }
  };

  const set = (patch: Partial<UserProfile>) => setProfile({ ...profile, ...patch });
  const schools = profile.education.map((e) => e.school);
  const orgs = profile.companies.map((c) => c.name);

  return (
    <div className="grid max-w-5xl gap-8 lg:grid-cols-2">
      <div className="space-y-6">
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pick(e.dataTransfer.files[0]);
          }}
          className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-border bg-white p-8 text-center text-sm"
        >
          <FileUp className="size-6 text-muted" />
          <span className="font-medium">
            {file ? file.name : "Drop your CV here, or click to choose"}
          </span>
          <span className="text-muted">PDF, up to 5 MB</span>
          <input
            type="file"
            accept="application/pdf"
            className="sr-only"
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </label>
        <Button variant="outline" disabled={!file || busy !== ""} onClick={read}>
          {busy === "reading" && <Loader2 className="mr-2 size-4 animate-spin" />}Read my CV
        </Button>

        <label className="block text-sm font-medium">
          Hometown
          <input
            value={profile.hometown ?? ""}
            onChange={(e) => set({ hometown: e.target.value })}
            className="mt-1 block h-9 w-full rounded-md border border-border bg-white px-3 text-sm font-normal"
          />
        </label>
        <ChipField
          label="Interests"
          values={profile.interests}
          onChange={(interests) => set({ interests })}
        />
        <ChipField
          label="Roles you want"
          values={profile.targetRoles}
          onChange={(targetRoles) => set({ targetRoles })}
        />
        <ChipField
          label="Preferred sectors"
          values={profile.sectors}
          onChange={(sectors) => set({ sectors })}
        />
      </div>

      <aside className="space-y-4 rounded-lg border border-border bg-white p-6">
        <h2 className="font-semibold">What we read</h2>
        <p className="text-sm text-muted">
          {note || "Upload a CV, or add facts by hand. Everything here stays editable."}
        </p>
        <label className="block text-sm font-medium">
          Name
          <input
            value={profile.name}
            onChange={(e) => set({ name: e.target.value })}
            className="mt-1 block h-9 w-full rounded-md border border-border bg-white px-3 text-sm font-normal"
          />
        </label>
        <ChipField
          label="Education"
          values={schools}
          onChange={(v) =>
            set({
              education: v.map(
                (school) => profile.education.find((e) => e.school === school) ?? { school },
              ),
            })
          }
        />
        <ChipField
          label="Companies"
          values={orgs}
          onChange={(v) =>
            set({
              companies: v.map(
                (name) => profile.companies.find((c) => c.name === name) ?? { name },
              ),
            })
          }
        />
        <ChipField label="Skills" values={profile.skills} onChange={(skills) => set({ skills })} />
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <Button className="w-full" disabled={busy !== ""} onClick={save}>
          {busy === "saving" && <Loader2 className="mr-2 size-4 animate-spin" />}Save and find
          people
        </Button>
      </aside>
    </div>
  );
}
