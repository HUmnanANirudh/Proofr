import Link from "next/link";
import { Wordmark } from "@/components/layout/wordmark";
import { buttonClass } from "@/components/ui/button";

export function LandingNav({ start, signedIn }: { start: string; signedIn: boolean }) {
  return (
    <header className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-5 md:px-8">
      <Wordmark />
      <nav aria-label="Page" className="mr-auto hidden gap-8 text-sm text-muted sm:flex md:ml-10">
        <a href="#how" className="transition-colors hover:text-foreground">
          How it works
        </a>
        <a href="#safe" className="transition-colors hover:text-foreground">
          Safe mode
        </a>
      </nav>
      {!signedIn && (
        <Link
          href="/login"
          className="ml-auto text-sm text-muted transition-colors hover:text-foreground sm:ml-0"
        >
          Log in
        </Link>
      )}
      <Link href={start} className={buttonClass({ size: "sm" })}>
        {signedIn ? "Open Proofr" : "Start with your CV"}
      </Link>
    </header>
  );
}
