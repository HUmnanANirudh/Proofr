"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const STEPS = [
  { href: "/onboarding", title: "Add your background", hint: "Upload your CV" },
  { href: "/people", title: "Find people", hint: "Ranked by what you share" },
  { href: "/review", title: "Review emails", hint: "Edit, then send a test" },
  { href: "/tracker", title: "Track replies", hint: "Follow up on time" },
] as const;

export function Stepper() {
  const pathname = usePathname();
  const current = STEPS.findIndex((s) => pathname.startsWith(s.href));
  return (
    <ol aria-label="How it works" className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-4">
      {STEPS.map((s, i) => (
        <li key={s.href}>
          <Link
            href={s.href}
            aria-current={i === current ? "step" : undefined}
            className={cn(
              "flex items-start gap-3 rounded-lg border border-border bg-white p-3 text-sm transition-colors hover:border-black/30",
              i === current && "border-primary ring-1 ring-primary",
            )}
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium",
                i === current
                  ? "bg-primary text-primary-foreground"
                  : i < current
                    ? "bg-green-100 text-green-800"
                    : "bg-black/5 text-muted",
              )}
            >
              {i < current ? "✓" : i + 1}
            </span>
            <span>
              <span className="block font-medium">{s.title}</span>
              <span className="block text-xs text-muted">{s.hint}</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
