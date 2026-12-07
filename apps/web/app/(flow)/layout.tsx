import Link from "next/link";
import { Stepper } from "@/components/layout/stepper";

export const dynamic = "force-dynamic";

export default function FlowLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 md:px-8">
          <span className="text-lg font-semibold tracking-tight">Coldmail</span>
          <Stepper />
          <nav aria-label="Browse" className="ml-auto flex gap-1 text-sm text-muted">
            <Link
              href="/explore"
              className="rounded-lg px-3 py-2 hover:bg-foreground/5 hover:text-foreground"
            >
              Explore
            </Link>
            <Link
              href="/lists"
              className="rounded-lg px-3 py-2 hover:bg-foreground/5 hover:text-foreground"
            >
              Lists
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">{children}</main>
    </>
  );
}
