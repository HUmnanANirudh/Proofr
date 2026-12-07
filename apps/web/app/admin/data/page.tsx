import { DataBrowser } from "@/components/admin/data-browser";
import { PageHeader } from "@/components/ui/page";

export default function DataPage() {
  return (
    <>
      <PageHeader title="Database">
        Search the tables, fix a value in place, or export a table as CSV.
      </PageHeader>
      <DataBrowser />
    </>
  );
}
