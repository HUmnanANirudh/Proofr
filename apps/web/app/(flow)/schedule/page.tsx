import { QueueList } from "@/components/schedule/queue-list";
import { SendDueButton } from "@/components/schedule/send-due-button";
import { SettingsForm } from "@/components/schedule/settings-form";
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
      <div className="grid gap-8 lg:grid-cols-[22rem_1fr]">
        <SettingsForm initial={settings} />
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Queue</h2>
            <SendDueButton />
          </div>
          <QueueList jobs={jobs} timezone={settings.timezone} />
          <p className="text-xs text-muted">
            Run <code>pnpm dispatch:watch</code> to send due emails automatically every 30 seconds.
          </p>
        </section>
      </div>
    </>
  );
}
