import Link from "next/link";
import { Stepper } from "@/components/layout/stepper";
import { Wordmark } from "@/components/layout/wordmark";

export const dynamic = "force-dynamic";

const BROWSE = [
  ["/explore", "Explore"],
  ["/lists", "Lists"],
] as const;

export default function FlowLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-10 gap-y-3 px-4 py-4 md:px-8">
          <Wordmark />
          <Stepper />
          <nav aria-label="Browse" className="ml-auto flex gap-6 text-sm text-muted">
            {BROWSE.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="transition-colors transition-colors hover:text-foreground"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 md:px-8">{children}</main>
    </>
  );
}
