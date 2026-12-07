"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { UserProfile } from "@proofr/shared";
import { CvUpload } from "@/components/onboarding/cv-upload";
import { ChipField } from "@/components/shared/chip-field";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Notice } from "@/components/ui/page";
import { api, jsonInit } from "@/lib/api";
import { CITIES, INTERESTS, ROLES, SECTORS } from "@/lib/profile-options";
import { useAction } from "@/lib/use-action";

export function ProfileForm({ initial }: { initial: UserProfile }) {
  const router = useRouter();
  const [profile, setProfile] = useState(initial);
  const { busy, msg, run } = useAction();
  const set = (patch: Partial<UserProfile>) => setProfile({ ...profile, ...patch });
  const save = () =>
    run(async () => {
      await api("/profile/profile", jsonInit("PUT", profile));
      router.push("/people");
      router.refresh(); // the steps unlock once a profile is saved
    });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-6">
        <CvUpload answers={profile} onRead={setProfile} />
        <Field label="Where are you from?" hint="Shared hometowns make for warm openers.">
          <Select
            value={profile.hometown ?? ""}
            onChange={(e) => set({ hometown: e.target.value })}
            className="w-full"
          >
            <option value="">Choose a city</option>
            {[...new Set([profile.hometown, ...CITIES])]
              .filter((c): c is string => !!c)
              .map((c) => (
                <option key={c}>{c}</option>
              ))}
          </Select>
        </Field>
        <ChipField
          label="What are you into?"
          values={profile.interests}
          options={INTERESTS}
          onChange={(interests) => set({ interests })}
        />
        <ChipField
          label="What kind of role do you want?"
          values={profile.targetRoles}
          options={ROLES}
          onChange={(targetRoles) => set({ targetRoles })}
        />
        <ChipField
          label="Which sectors excite you?"
          values={profile.sectors}
          options={SECTORS}
          onChange={(sectors) => set({ sectors })}
        />
      </section>

      <aside className="space-y-5 rounded-lg bg-surface p-6 lg:self-start">
        <div>
          <h2 className="text-lg font-semibold">What we picked up</h2>
          <p className="mt-1 text-sm text-muted">
            Upload a CV and we&apos;ll fill this in, or type it yourself. Press Enter to add an
            item.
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
        {msg && !msg.ok && (
          <Notice ok={false}>We couldn&apos;t save that ({msg.text}). Please try again.</Notice>
        )}
        <Button className="w-full" disabled={busy} onClick={save}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          Save and see who to write to
        </Button>
      </aside>
    </div>
  );
}
