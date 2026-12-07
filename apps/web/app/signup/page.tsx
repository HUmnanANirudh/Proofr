import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { Wordmark } from "@/components/layout/wordmark";
import { PageHeader } from "@/components/ui/page";
import { getSession } from "@/lib/auth/current";

export default async function SignupPage() {
  if (await getSession()) redirect("/onboarding");
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <Wordmark />
      <div className="mt-16">
        <PageHeader title="Create your account" />
        <AuthForm mode="signup" />
      </div>
    </main>
  );
}
