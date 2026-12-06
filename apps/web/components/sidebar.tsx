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
    <nav className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border p-3 md:w-52 md:flex-col md:items-stretch md:border-b-0 md:border-r md:p-4">
      <span className="mr-3 text-lg font-semibold md:mb-4 md:mr-0">Coldmail</span>
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={cn(
            "whitespace-nowrap rounded-md px-3 py-2 text-sm hover:bg-black/5",
            pathname.startsWith(n.href) && "bg-black/5 font-medium",
          )}
        >
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
