import { ExploreBrowser } from "@/components/explore-browser";
import { PageHeader } from "@/components/ui/page";
import { getExplore, getLists } from "@/lib/clients";

export default async function ExplorePage() {
  const [initial, lists] = await Promise.all([getExplore(), getLists()]);
  return (
    <>
      <PageHeader title="Explore the startups">
        Browse every founder in the database. Add the ones you like to a list, then write to the
        whole list at once.
      </PageHeader>
      <ExploreBrowser initial={initial} initialLists={lists} />
    </>
  );
}
