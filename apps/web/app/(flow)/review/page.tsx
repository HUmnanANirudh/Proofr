import { DraftsWorkspace } from "@/components/drafts/drafts-workspace";
import { ShortcutsHint } from "@/components/drafts/shortcuts-hint";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { getDrafts, getPeople, getProfile, getResumes, getTemplates } from "@/lib/clients";

export default async function ReviewPage() {
  const [people, drafts, templates, profile, resumes] = await Promise.all([
    getPeople(),
    getDrafts(),
    getTemplates(),
    getProfile(),
    getResumes(),
  ]);
  const withDrafts = people.filter((p) => drafts.some((d) => d.personId === p.id));
  return (
    <>
      <PageHeader title="Your drafts">
        Read each one, make it sound like you, then send yourself a test. In safe mode nothing ever
        reaches a founder.
      </PageHeader>
      {withDrafts.length === 0 ? (
        <EmptyState title="No drafts yet" href="/people" cta="Choose people to write to">
          Pick a few people and we'll write a first draft for each of them.
        </EmptyState>
      ) : (
        <DraftsWorkspace
          people={withDrafts}
          drafts={drafts}
          templates={templates}
          myName={profile.name}
          resumes={resumes}
          footer={<ShortcutsHint />}
        />
      )}
    </>
  );
}
