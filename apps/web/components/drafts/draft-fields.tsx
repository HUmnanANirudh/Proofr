import { wordCount, type Draft, type Resume } from "@coldmail/shared";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Chip } from "@/components/ui/page";
import { cn } from "@/lib/utils";

/** Facts, subject, message and resume choice for one draft. The parent owns the state. */
export function DraftFields({
  draft,
  resumes,
  bodyRef,
  onEdit,
}: {
  draft: Draft;
  resumes: Resume[];
  bodyRef: React.Ref<HTMLTextAreaElement>;
  onEdit: (patch: Partial<Draft>) => void;
}) {
  const n = wordCount(draft.body);
  const fine = n >= 80 && n <= 120;
  const fallback = resumes.find((r) => r.isDefault);
  return (
    <>
      <div className="space-y-1.5">
        <h3 className="text-sm font-semibold">What this email draws on</h3>
        <ul className="flex flex-wrap gap-2">
          {draft.factsUsed.map((f) => (
            <li key={f}>
              <Chip className="first-letter:uppercase">{f}</Chip>
            </li>
          ))}
          {draft.factsUsed.length === 0 && (
            <li className="text-sm text-muted">
              You have nothing in common on record yet, so this one stays general.
            </li>
          )}
        </ul>
      </div>

      <Field label="Subject">
        <Input value={draft.subject} onChange={(e) => onEdit({ subject: e.target.value })} />
      </Field>
      <Field label="Message" hint={`${n} words. Short emails get answered: aim for 80 to 120.`}>
        <Textarea
          ref={bodyRef}
          rows={12}
          value={draft.body}
          onChange={(e) => onEdit({ body: e.target.value })}
          className={cn("field-sizing-content min-h-64", !fine && "border-warn/50")}
        />
      </Field>

      <Field
        label="Resume to attach"
        hint={
          resumes.length === 0
            ? "Upload one on the About you page. Without it, nothing is attached."
            : "Nothing is attached by default: first emails with an attachment are more likely to be filtered. Pick a resume to attach one."
        }
      >
        <Select
          value={draft.resumeId ?? ""}
          onChange={(e) => onEdit({ resumeId: e.target.value || null })}
          disabled={resumes.length === 0}
        >
          <option value="none">No attachment</option>
          <option value="">Default{fallback ? ` (${fallback.label})` : ""}</option>
          {resumes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </Select>
      </Field>
    </>
  );
}
