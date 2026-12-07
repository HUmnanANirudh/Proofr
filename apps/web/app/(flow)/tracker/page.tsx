import { TrackerBoard } from "@/components/tracker/tracker-board";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { getBoard } from "@/lib/clients";

export default async function TrackerPage() {
  const cards = await getBoard();
  return (
    <>
      <PageHeader title="Your conversations">
        Drag a card as things move along, or use its menu. Set a follow-up date so no one slips
        through.
      </PageHeader>
      {cards.length === 0 ? (
        <EmptyState title="Nothing to follow yet" href="/people" cta="Choose people to write to">
          Everyone you write a draft for shows up here.
        </EmptyState>
      ) : (
        <TrackerBoard initial={cards} />
      )}
    </>
  );
}
