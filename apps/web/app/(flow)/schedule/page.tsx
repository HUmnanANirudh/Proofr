import { ScheduleBoard } from "@/components/schedule-board";
import { PageHeader } from "@/components/ui/page";
import { getJobs, getSettings } from "@/lib/clients";

export default async function SchedulePage() {
  const [jobs, settings] = await Promise.all([getJobs(), getSettings()]);
  return (
    <>
      <PageHeader title="When your emails go out">
        Emails are spread across business hours, a few minutes apart, so they read like a person
        wrote them. In safe mode each one goes to your own test address.
      </PageHeader>
      <ScheduleBoard initialJobs={jobs} initialSettings={settings} />
    </>
  );
}
