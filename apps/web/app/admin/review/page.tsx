import { ReviewQueue } from "@/components/admin/review-queue";
import { PageHeader } from "@/components/ui/page";
import { pendingResults } from "@/lib/admin/queries";

export default async function ReviewPage() {
  return (
    <>
      <PageHeader title="Review queue">
        Scraped founders and addresses wait here with their source. Approve what is right and it
        joins the main tables.
      </PageHeader>
      <ReviewQueue initial={await pendingResults()} />
    </>
  );
}
