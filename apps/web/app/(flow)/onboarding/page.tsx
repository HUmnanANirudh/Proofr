import { OnboardingForm } from "@/components/onboarding-form";
import { ResumeLibrary } from "@/components/resume-library";
import { PageHeader } from "@/components/ui/page";

export default function OnboardingPage() {
  return (
    <>
      <PageHeader title="Tell us a bit about you">
        Your CV and a few answers help us find founders you genuinely have something in common with.
        Nothing is sent to anyone yet.
      </PageHeader>
      <OnboardingForm />
      <ResumeLibrary />
    </>
  );
}
