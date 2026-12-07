import { EXPLORE_PAGE_SIZE, type ExploreQuery, type ExploreResult } from "@coldmail/shared";
import { listPeople } from "./people";

const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x))].sort();

/** Search and filter the founder pool. Filtering runs in memory: the pool is a few hundred rows. */
export async function explore(query: ExploreQuery): Promise<ExploreResult> {
  const all = await listPeople();
  const q = query.q?.toLowerCase();
  const hits = all.filter(
    (p) =>
      (!q ||
        [p.name, p.title, p.company.name, p.company.oneLiner].some((s) =>
          s?.toLowerCase().includes(q),
        )) &&
      (!query.sector || p.company.sector === query.sector) &&
      (!query.stage || p.company.stage === query.stage) &&
      (!query.city || p.company.city === query.city) &&
      (!query.hiring || p.company.isHiring),
  );
  const from = query.page * EXPLORE_PAGE_SIZE;
  return {
    items: hits.slice(from, from + EXPLORE_PAGE_SIZE),
    total: hits.length,
    facets: {
      sectors: uniq(all.map((p) => p.company.sector)),
      stages: uniq(all.map((p) => p.company.stage)),
      cities: uniq(all.map((p) => p.company.city)),
    },
  };
}
