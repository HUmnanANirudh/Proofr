import Link from "next/link";
import { Wordmark } from "@/components/layout/wordmark";
import { buttonClass } from "@/components/ui/button";

export function LandingNav() {
  return (
    <header className="mx-auto flex max-w-6xl items-center gap-8 px-4 py-5 md:px-8">
      <Wordmark />
      <nav
        aria-label="Page"
        className="ml-auto hidden gap-8 text-sm text-muted sm:flex md:ml-16 md:mr-auto"
      >
        <a href="#how" className="transition-colors transition-colors hover:text-foreground">
          How it works
        </a>
        <a href="#safe" className="transition-colors transition-colors hover:text-foreground">
          Safe mode
        </a>
      </nav>
      <Link href="/onboarding" className={`${buttonClass({ size: "sm" })} ml-auto sm:ml-0`}>
        Start with your CV
      </Link>
    </header>
  );
}
