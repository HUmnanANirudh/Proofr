import Link from "next/link";
import { cn } from "@/lib/utils";

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8 max-w-2xl space-y-2">
      <h1 className="text-balance font-display text-4xl leading-tight tracking-tight">{title}</h1>
      {children && <p className="text-pretty text-muted">{children}</p>}
    </header>
  );
}

/** Empty states say what to do next, not just "nothing here". */
export function EmptyState({
  title,
  children,
  href,
  cta,
}: {
  title: string;
  children: React.ReactNode;
  href?: string;
  cta?: string;
}) {
  return (
    <div className="rounded-lg bg-surface px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</p>
      {href && cta && (
        <Link
          href={href}
          className="mt-4 inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors duration-200 hover:bg-foreground"
        >
          {cta}
        </Link>
      )}
    </div>
  );
}

export const Chip = ({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "accent";
  className?: string;
}) => (
  <span
    className={cn(
      "inline-block rounded-full px-2.5 py-0.5 text-xs",
      tone === "accent" ? "bg-primary-soft text-primary" : "bg-surface text-muted",
      className,
    )}
  >
    {children}
  </span>
);

export const Notice = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => (
  <p
    role={ok ? "status" : "alert"}
    className={cn(
      "rounded-lg px-3 py-2 text-sm",
      ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger",
    )}
  >
    {children}
  </p>
);
