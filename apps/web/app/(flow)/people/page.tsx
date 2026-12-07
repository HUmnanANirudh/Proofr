import { Suspense } from "react";
import { PeopleTable } from "@/components/people/people-table";
import { DraftBar } from "@/components/people/draft-bar";
import { DrawerShell } from "@/components/people/drawer-shell";
import { PersonDrawer } from "@/components/people/person-drawer";
import { SelectionProvider } from "@/components/shared/selection";
import { UrlSelect } from "@/components/shared/url-filters";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { getRanked } from "@/lib/clients";
import { flatParams, withParams, type SearchParams } from "@/lib/search-params";

const FILTERS = [
  ["sector", "All sectors"],
  ["stage", "All stages"],
  ["city", "All cities"],
] as const;
const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x))].sort();

export default async function PeoplePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await flatParams(searchParams);
  const everyone = await getRanked();
  const rows = everyone.filter((p) =>
    FILTERS.every(([k]) => !params[k] || p.company[k] === params[k]),
  );
  const open = Number(params.person) || null;
  return (
    <>
      <PageHeader title="People worth writing to">
        Ranked by what you share with them: school, past employers, city and sector. Open a name to
        see the full picture.
      </PageHeader>
      {everyone.length === 0 ? (
        <EmptyState title="We don't have anyone to show yet">
          Once founders are added to the database they'll appear here.
        </EmptyState>
      ) : (
        <SelectionProvider max={20}>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            {FILTERS.map(([k, all]) => (
              <UrlSelect
                key={k}
                name={k}
                all={all}
                options={uniq(everyone.map((p) => p.company[k]))}
              />
            ))}
            <DraftBar />
          </div>
          {rows.length === 0 ? (
            <EmptyState title="No one matches those filters">
              Try clearing a filter to see everyone again.
            </EmptyState>
          ) : (
            <PeopleTable rows={rows} params={params} />
          )}
        </SelectionProvider>
      )}
      {open && (
        <Suspense
          key={open}
          fallback={
            <DrawerShell closeHref={withParams("/people", params, { person: undefined })}>
              <div aria-busy="true" className="h-40 animate-pulse rounded-xl bg-foreground/5" />
            </DrawerShell>
          }
        >
          <PersonDrawer
            id={open}
            closeHref={withParams("/people", params, { person: undefined })}
          />
        </Suspense>
      )}
    </>
  );
}
