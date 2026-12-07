import { TrackerBoard } from "@/components/tracker/tracker-board";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { getBoard, requireProfile } from "@/lib/clients";

export default async function TrackerPage() {
  await requireProfile();
  const cards = await getBoard();
  return (
    <>
      <PageHeader title="Your conversations" />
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
