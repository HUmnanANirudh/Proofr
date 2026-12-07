import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { withParams, type Params } from "@/lib/search-params";

/** Previous/next as plain links: the page number is just another URL parameter. */
export function Pager({
  path,
  params,
  page,
  hasNext,
  label,
}: {
  path: string;
  params: Params;
  page: number;
  hasNext: boolean;
  label: string;
}) {
  const go = (p: number) => withParams(path, params, { page: p ? String(p) : undefined });
  const link = (to: number, label: string, off: boolean) =>
    off ? (
      <span
        aria-disabled
        className={buttonClass({ variant: "outline", size: "sm" }) + " opacity-50"}
      >
        {label}
      </span>
    ) : (
      <Link href={go(to)} className={buttonClass({ variant: "outline", size: "sm" })}>
        {label}
      </Link>
    );
  return (
    <nav aria-label="Pages" className="flex items-center gap-2 text-sm">
      {link(page - 1, "Previous", page <= 0)}
      <span className="text-muted">{label}</span>
      {link(page + 1, "Next", !hasNext)}
    </nav>
  );
}
