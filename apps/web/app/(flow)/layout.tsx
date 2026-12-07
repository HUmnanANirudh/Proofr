import Link from "next/link";
import { Stepper } from "@/components/layout/stepper";
import { LogoutButton } from "@/components/layout/logout-button";
import { Wordmark } from "@/components/layout/wordmark";
import { requireSession } from "@/lib/auth/current";
import { getProfile } from "@/lib/clients";

export const dynamic = "force-dynamic";

const BROWSE = [
  ["/explore", "Explore"],
  ["/lists", "Lists"],
] as const;

export default async function FlowLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const ready = (await getProfile()).name.trim() !== "";
  return (
    <>
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-10 gap-y-3 px-4 py-4 md:px-8">
          <Wordmark />
          <Stepper ready={ready} />
          <nav aria-label="Browse" className="ml-auto flex gap-6 text-sm text-muted">
            {BROWSE.map(([href, label]) =>
              ready ? (
                <Link key={href} href={href} className="transition-colors hover:text-foreground">
                  {label}
                </Link>
              ) : (
                <span
                  key={href}
                  title="Save your profile first"
                  aria-disabled="true"
                  className="cursor-not-allowed text-muted/50"
                >
                  {label}
                </span>
              ),
            )}
            {session.role === "admin" && (
              <Link href="/admin" className="transition-colors hover:text-foreground">
                Admin
              </Link>
            )}
          </nav>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 md:px-8">{children}</main>
    </>
  );
}
