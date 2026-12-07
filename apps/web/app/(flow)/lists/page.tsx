import { ListsBoard } from "@/components/lists-board";
import { PageHeader } from "@/components/ui/page";
import { getLists } from "@/lib/clients";

export default async function ListsPage() {
  return (
    <>
      <PageHeader title="Your lists">
        Groups of founders you picked. Their email addresses show here, and you can draft emails for
        a whole list.
      </PageHeader>
      <ListsBoard initial={await getLists()} />
    </>
  );
}
