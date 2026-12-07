import { DraftsWorkspace } from "@/components/drafts/drafts-workspace";
import { ShortcutsHint } from "@/components/drafts/shortcuts-hint";
import { EmptyState, PageHeader } from "@/components/ui/page";
import { getDrafts, getPeople, getResumes, getTemplates, requireProfile } from "@/lib/clients";

export default async function ReviewPage() {
  const [people, drafts, templates, profile, resumes] = await Promise.all([
    getPeople(),
    getDrafts(),
    getTemplates(),
    requireProfile(),
    getResumes(),
  ]);
  const withDrafts = people.filter((p) => drafts.some((d) => d.personId === p.id));
  return (
    <>
      <PageHeader title="Your drafts" />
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
