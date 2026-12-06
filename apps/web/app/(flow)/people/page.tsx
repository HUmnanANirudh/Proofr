import { PeopleTable } from "@/components/people-table";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { getRanked } from "@/lib/clients";

export default async function PeoplePage() {
  const people = await getRanked();
  return (
    <>
      <PageHeader title="People worth writing to">
        Ranked by what you share with them: school, past employers, city and sector. Open a name to
        see the full picture.
      </PageHeader>
      {people.length === 0 ? (
        <EmptyState title="We don't have anyone to show yet">
          Once founders are added to the database they'll appear here.
        </EmptyState>
      ) : (
        <PeopleTable people={people} />
      )}
    </>
  );
}
