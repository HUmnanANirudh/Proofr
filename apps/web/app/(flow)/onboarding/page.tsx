import { OnboardingForm } from "@/components/onboarding-form";

export default function OnboardingPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Add your background</h1>
        <p className="mt-1 text-sm text-muted">
          We use this to find founders you actually have something in common with.
        </p>
      </div>
      <OnboardingForm />
    </section>
  );
}
