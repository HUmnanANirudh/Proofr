import Link from "next/link";
import { LogoutButton } from "@/components/admin/logout-button";

export const dynamic = "force-dynamic";

const LINKS = [
  { href: "/admin", label: "Jobs and stats" },
  { href: "/admin/review", label: "Review queue" },
  { href: "/admin/data", label: "Database" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 md:px-8">
          <span className="text-lg font-semibold tracking-tight">Coldmail admin</span>
          <nav aria-label="Admin" className="flex gap-1 text-sm">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-lg px-3 py-2 text-muted hover:bg-foreground/5 hover:text-foreground"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <span className="ml-auto flex items-center gap-4 text-sm">
            <Link href="/people" className="text-muted hover:text-foreground">
              Back to the app
            </Link>
            <LogoutButton />
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">{children}</main>
    </>
  );
}
