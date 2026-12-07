import { ListDetailView } from "@/components/lists/list-detail";
import { ListNav } from "@/components/lists/list-nav";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { getList, getLists } from "@/lib/clients";
import { flatParams, type SearchParams } from "@/lib/search-params";

export default async function ListsPage({ searchParams }: { searchParams: SearchParams }) {
  const lists = await getLists();
  const openId = Number((await flatParams(searchParams)).list) || lists[0]?.id;
  const detail = openId ? await getList(openId).catch(() => null) : null;
  return (
    <>
      <PageHeader title="Your lists">
        Groups of founders you picked. Their email addresses show here, and you can draft emails for
        a whole list.
      </PageHeader>
      {lists.length === 0 ? (
        <EmptyState title="No lists yet" href="/explore" cta="Explore the startups">
          Find founders on the Explore page and add them to a list.
        </EmptyState>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
          <ListNav lists={lists} openId={detail?.id} />
          {detail && <ListDetailView detail={detail} />}
        </div>
      )}
    </>
  );
}
