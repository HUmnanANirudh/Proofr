import Link from "next/link";
import { EXPLORE_PAGE_SIZE } from "@coldmail/shared";
import { ExploreList } from "@/components/explore/explore-list";
import { ListTargetProvider, ListPanel } from "@/components/explore/list-target";
import { Pager } from "@/components/shared/pager";
import { UrlCheckbox, UrlSearch, UrlSelect } from "@/components/shared/url-filters";
import { buttonClass } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { getExplore, getLists } from "@/lib/clients";
import { flatParams, type SearchParams } from "@/lib/search-params";

const FILTER_KEYS = ["q", "sector", "stage", "city", "hiring"] as const;

export default async function ExplorePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await flatParams(searchParams);
  const [data, lists] = await Promise.all([getExplore(params), getLists()]);
  const page = Number(params.page) || 0;
  return (
    <>
      <PageHeader title="Explore the startups">
        Browse every founder in the database. Add the ones you like to a list, then write to the
        whole list at once.
      </PageHeader>
      <ListTargetProvider lists={lists}>
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <UrlSearch name="q" placeholder="Search founders or companies" />
            <UrlSelect name="sector" all="All sectors" options={data.facets.sectors} />
            <UrlSelect name="stage" all="All stages" options={data.facets.stages} />
            <UrlSelect name="city" all="All cities" options={data.facets.cities} />
            <UrlCheckbox name="hiring" label="Hiring now" />
            {FILTER_KEYS.some((k) => params[k]) && (
              <Link href="/explore" className={buttonClass({ variant: "ghost", size: "sm" })}>
                Clear filters
              </Link>
            )}
          </div>
          <ListPanel />
          {data.items.length === 0 ? (
            <EmptyState title="No one matches">
              Try removing a filter or searching for something else.
            </EmptyState>
          ) : (
            <ExploreList items={data.items} />
          )}
          <Pager
            path="/explore"
            params={params}
            page={page}
            hasNext={(page + 1) * EXPLORE_PAGE_SIZE < data.total}
            label={`Page ${page + 1} of ${Math.max(1, Math.ceil(data.total / EXPLORE_PAGE_SIZE))} · ${data.total} founders`}
          />
        </div>
      </ListTargetProvider>
    </>
  );
}
