"use client";

import { FileUp, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RESUMES_CHANGED } from "@/components/resume-library";
import { UserProfileSchema, type UserProfile } from "@coldmail/shared";
import { ChipField } from "@/components/chip-field";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Notice } from "@/components/ui/page";
import { api, callApi, jsonInit } from "@/lib/api";

const EMPTY: UserProfile = UserProfileSchema.parse({});

export function OnboardingForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [profile, setProfile] = useState<UserProfile>(EMPTY);
  const [busy, setBusy] = useState<"" | "reading" | "saving">("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    api("/profile/profile")
      .then((p) => setProfile(UserProfileSchema.parse(p)))
      .catch(() => {}); // nothing saved yet: start empty
  }, []);

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (f.type !== "application/pdf")
      return setError("That doesn't look like a PDF. Export your CV as a PDF and try again.");
    if (f.size > 5 * 1024 * 1024) return setError("That PDF is over 5 MB. Try a smaller export.");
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
      const { text } = await api<{ text: string }>("/profile/profile/parse", {
        method: "POST",
        body: form,
      });
      const { data, headers } = await callApi(
        "/profile/profile/extract",
        jsonInit("POST", {
          text,
          answers: {
            hometown: profile.hometown,
            interests: profile.interests,
            targetRoles: profile.targetRoles,
            sectors: profile.sectors,
          },
        }),
      );
      setNote(
        headers.get("x-used-llm") === "true"
          ? "We read your CV with an AI model. Please check it over."
          : "We read your CV with simple rules, so some things may be missing. Please fill in the gaps.",
      );
      setProfile(UserProfileSchema.parse(data));
      window.dispatchEvent(new Event(RESUMES_CHANGED)); // the CV was added to the library
    } catch (e) {
      setError(
        `We couldn't read that CV (${(e as Error).message}). You can still add the details by hand.`,
      );
    } finally {
      setBusy("");
    }
  };

  const save = async () => {
    setBusy("saving");
    setError("");
    try {
      await api("/profile/profile", jsonInit("PUT", profile));
      router.push("/people");
    } catch (e) {
      setError(`We couldn't save that (${(e as Error).message}). Please try again.`);
      setBusy("");
    }
  };

  const set = (patch: Partial<UserProfile>) => setProfile({ ...profile, ...patch });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-6">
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
        <Button variant="outline" disabled={!file || busy !== ""} onClick={read}>
          {busy === "reading" && <Loader2 className="size-4 animate-spin" />}
          {busy === "reading" ? "Reading…" : "Read my CV"}
        </Button>

        <Field label="Where are you from?" hint="Shared hometowns make for warm openers.">
          <Input
            value={profile.hometown ?? ""}
            onChange={(e) => set({ hometown: e.target.value })}
          />
        </Field>
        <ChipField
          label="What are you into?"
          values={profile.interests}
          onChange={(interests) => set({ interests })}
        />
        <ChipField
          label="What kind of role do you want?"
          values={profile.targetRoles}
          onChange={(targetRoles) => set({ targetRoles })}
        />
        <ChipField
          label="Which sectors excite you?"
          values={profile.sectors}
          onChange={(sectors) => set({ sectors })}
        />
      </section>

      <aside className="space-y-5 rounded-xl border border-border bg-surface p-6 lg:self-start">
        <div>
          <h2 className="text-lg font-semibold">What we picked up</h2>
          <p className="mt-1 text-sm text-muted">
            {note ||
              "Upload a CV and we'll fill this in, or type it yourself. Everything stays editable."}
          </p>
        </div>
        <Field label="Your name">
          <Input value={profile.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <ChipField
          label="Where you studied"
          values={profile.education.map((e) => e.school)}
          onChange={(v) =>
            set({
              education: v.map(
                (school) => profile.education.find((e) => e.school === school) ?? { school },
              ),
            })
          }
        />
        <ChipField
          label="Where you've worked"
          values={profile.companies.map((c) => c.name)}
          onChange={(v) =>
            set({
              companies: v.map(
                (name) => profile.companies.find((c) => c.name === name) ?? { name },
              ),
            })
          }
        />
        <ChipField
          label="Your skills"
          values={profile.skills}
          onChange={(skills) => set({ skills })}
        />
        {error && <Notice ok={false}>{error}</Notice>}
        <Button className="w-full" disabled={busy !== ""} onClick={save}>
          {busy === "saving" && <Loader2 className="size-4 animate-spin" />}
          Save and see who to write to
        </Button>
      </aside>
    </div>
  );
}
