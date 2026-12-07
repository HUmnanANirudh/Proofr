import type { Resume } from "@coldmail/shared";
import { ResumeUpload } from "@/components/onboarding/resume-upload";
import { ApiButton } from "@/components/shared/api-button";
import { Chip, EmptyState } from "@/components/ui/page";

/** Several named PDFs, one default. Files stay on this machine (D-025). */
export function ResumeLibrary({ resumes }: { resumes: Resume[] }) {
  return (
    <section className="mt-10 max-w-2xl space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Your resumes</h2>
        <p className="text-sm text-muted">
          Keep a version per kind of role. The default is attached to your emails unless a draft
          says otherwise.
        </p>
      </div>
      {resumes.length === 0 ? (
        <EmptyState title="No resumes yet">Reading your CV above adds it here too.</EmptyState>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface text-sm">
          {resumes.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1 truncate font-medium">{r.label}</span>
              {r.isDefault ? (
                <Chip tone="accent">Default</Chip>
              ) : (
                <ApiButton
                  size="sm"
                  variant="outline"
                  method="PUT"
                  path={`/profile/resumes/${r.id}/default`}
                >
                  Make default
                </ApiButton>
              )}
              <ApiButton
                size="sm"
                variant="ghost"
                method="DELETE"
                path={`/profile/resumes/${r.id}`}
              >
                Delete
              </ApiButton>
            </li>
          ))}
        </ul>
      )}
      <ResumeUpload />
    </section>
  );
}
