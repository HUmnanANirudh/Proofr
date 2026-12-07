import { ReviewQueue } from "@/components/admin/review-queue";
import { PageHeader } from "@/components/ui/page";
import { pendingResults } from "@/lib/admin/queries";

export default async function ReviewPage() {
  return (
    <>
      <PageHeader title="Review queue" />
      <ReviewQueue rows={await pendingResults()} />
    </>
  );
}
