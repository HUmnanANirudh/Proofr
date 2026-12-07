"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const STEPS = [
  { href: "/onboarding", title: "About you" },
  { href: "/people", title: "People" },
  { href: "/review", title: "Drafts" },
  { href: "/schedule", title: "Schedule" },
  { href: "/tracker", title: "Conversations" },
] as const;

/** The one navigation: the five steps of the flow, in order. Steps after the first wait for a saved profile. */
export function Stepper({ ready }: { ready: boolean }) {
  const pathname = usePathname();
  const current = STEPS.findIndex((s) => pathname.startsWith(s.href));
  return (
    <nav aria-label="Steps">
      <ol className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
        {STEPS.map((s, i) => (
          <li key={s.href}>
            {i > 0 && !ready ? (
              <span
                title="Save your profile first"
                aria-disabled="true"
                className="inline-block cursor-not-allowed border-b-2 border-transparent py-1 text-muted/50"
              >
                {s.title}
              </span>
            ) : (
              <Link
                href={s.href}
                aria-current={i === current ? "step" : undefined}
                className={cn(
                  "inline-block border-b-2 py-1 transition-colors duration-200",
                  i === current
                    ? "border-accent font-semibold text-primary"
                    : "border-transparent text-muted hover:border-border hover:text-foreground",
                )}
              >
                {s.title}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
