"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export const NAV = [
  { href: "/onboarding", label: "Background" },
  { href: "/people", label: "People" },
  { href: "/review", label: "Review" },
  { href: "/tracker", label: "Tracker" },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav className="flex w-52 shrink-0 flex-col gap-1 border-r border-border p-4">
      <span className="mb-4 text-lg font-semibold">Coldmail</span>
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={cn(
            "rounded-md px-3 py-2 text-sm hover:bg-black/5",
            pathname.startsWith(n.href) && "bg-black/5 font-medium",
          )}
        >
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
