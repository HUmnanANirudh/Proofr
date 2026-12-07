import Link from "next/link";
import { Wordmark } from "@/components/layout/wordmark";
import { buttonClass } from "@/components/ui/button";

export function Closing({ start }: { start: string }) {
  return (
    <>
      <section id="safe" className="scroll-mt-8 bg-surface px-4 py-24 text-center md:py-32">
        <h2 className="mx-auto max-w-2xl text-balance font-display text-4xl leading-tight tracking-tight text-primary md:text-5xl">
          Nothing reaches a founder until you say so.
        </h2>
        <p className="mx-auto mt-5 max-w-md text-pretty text-muted">
          Safe mode is on by default. You read exactly what a founder would, in your own inbox.
        </p>
        <Link href={start} className={`${buttonClass()} mt-8`}>
          Start with your CV
        </Link>
      </section>
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-8 text-sm text-muted md:px-8">
        <Wordmark />
        <p>Founder details come from public pages, and every fact keeps its source link.</p>
      </footer>
    </>
  );
}
