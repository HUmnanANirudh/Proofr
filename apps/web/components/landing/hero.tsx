import Link from "next/link";
import { Envelope } from "@/components/landing/envelope";
import { buttonClass } from "@/components/ui/button";

export function Hero() {
  return (
    <section>
      <div className="mx-auto flex max-w-5xl flex-col items-center px-4 pb-16 pt-12 text-center md:pt-20">
        <h1 className="text-balance font-display text-[clamp(2.5rem,5.6vw,4.25rem)] leading-[1.05] tracking-tight text-primary">
          Write to founders you actually have something in common with.
        </h1>
        <p className="mt-6 max-w-[24rem] text-pretty text-lg text-foreground">
          Coldmail ranks founders by what you share and writes each email from those facts.
        </p>
        <Link href="/onboarding" className={`${buttonClass()} mt-8`}>
          Start with your CV
        </Link>
        <p className="mt-3 text-sm text-muted">
          No sign-up. Nothing reaches a founder while safe mode is on.
        </p>
      </div>

      <div className="relative overflow-x-clip pb-14">
        <div className="absolute inset-x-0 bottom-0 top-[34%] bg-surface" />
        <div className="absolute inset-x-0 top-[50%] h-[24%] -rotate-3 scale-x-110 bg-accent" />
        <div className="relative flex justify-center">
          <Envelope />
        </div>
        <p className="relative mt-8 text-center text-sm text-muted">
          An example letter. The names are sample data.
        </p>
      </div>
    </section>
  );
}
