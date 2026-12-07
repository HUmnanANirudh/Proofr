import { LoginForm } from "@/components/admin/login-form";
import { PageHeader } from "@/components/ui/page";

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <PageHeader title="Admin login" />
      <LoginForm />
    </main>
  );
}
