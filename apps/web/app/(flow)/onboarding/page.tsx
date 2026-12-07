import { ProfileForm } from "@/components/onboarding/profile-form";
import { ResumeLibrary } from "@/components/onboarding/resume-library";
import { PageHeader } from "@/components/ui/page";
import { getProfile, getResumes } from "@/lib/clients";

export default async function OnboardingPage() {
  const [profile, resumes] = await Promise.all([getProfile(), getResumes()]);
  return (
    <>
      <PageHeader title="Tell us a bit about you">
        Your CV and a few answers help us find founders you genuinely have something in common with.
        Nothing is sent to anyone yet.
      </PageHeader>
      <ProfileForm initial={profile} />
      <ResumeLibrary resumes={resumes} />
    </>
  );
}
