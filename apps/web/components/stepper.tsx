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

/** The one navigation: the five steps of the flow, in order. */
export function Stepper() {
  const pathname = usePathname();
  const current = STEPS.findIndex((s) => pathname.startsWith(s.href));
  return (
    <nav aria-label="Steps" className="-mx-1 overflow-x-auto">
      <ol className="flex min-w-max items-center gap-1 px-1">
        {STEPS.map((s, i) => (
          <li key={s.href}>
            <Link
              href={s.href}
              aria-current={i === current ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors duration-150 hover:bg-foreground/5",
                i === current ? "bg-primary-soft font-medium text-primary" : "text-muted",
              )}
            >
              <span
                className={cn(
                  "tabular flex size-5 items-center justify-center rounded-full text-xs",
                  i === current ? "bg-primary text-primary-foreground" : "bg-foreground/10",
                )}
              >
                {i + 1}
              </span>
              {s.title}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
