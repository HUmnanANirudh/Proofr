import { DataTable } from "@/components/admin/data-table";
import { Pager } from "@/components/shared/pager";
import { UrlSearch } from "@/components/shared/url-filters";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { browse, isTable, TABLES, type TableName } from "@/lib/admin/queries";
import { flatParams, withParams, type SearchParams } from "@/lib/search-params";
import Link from "next/link";

const PAGE_SIZE = 50;

export default async function DataPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await flatParams(searchParams);
  const table: TableName = params.table && isTable(params.table) ? params.table : "companies";
  const q = params.q?.trim() ?? "";
  const page = Math.max(0, Number(params.page) || 0);
  const data = await browse(table, q, PAGE_SIZE, page * PAGE_SIZE);
  return (
    <>
      <PageHeader title="Database">
        Search the tables, fix a value in place, or export a table as CSV.
      </PageHeader>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(TABLES) as TableName[]).map((t) => (
            <Link
              key={t}
              href={withParams("/admin/data", { table: t })}
              className={buttonClass({ size: "sm", variant: t === table ? "default" : "outline" })}
            >
              {t}
            </Link>
          ))}
          <UrlSearch name="q" placeholder="Search" />
          <a
            href={`/api/admin/data/${table}?q=${encodeURIComponent(q)}&format=csv`}
            className={buttonClass({ size: "sm", variant: "outline" })}
          >
            Export CSV
          </a>
        </div>
        {data.rows.length === 0 ? (
          <EmptyState title="No rows">Nothing matches that search.</EmptyState>
        ) : (
          <DataTable table={table} data={data} />
        )}
        <Pager
          path="/admin/data"
          params={params}
          page={page}
          hasNext={data.rows.length === PAGE_SIZE}
          label={`Page ${page + 1}`}
        />
      </div>
    </>
  );
}
