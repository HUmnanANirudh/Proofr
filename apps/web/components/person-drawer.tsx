"use client";

import { ExternalLink, X } from "lucide-react";
import { useEffect, useState } from "react";
import { PersonDetailSchema, type PersonDetail } from "@coldmail/shared";
import { EmailBadge } from "@/components/email-badge";

type State = { id: number; person?: PersonDetail; error?: string };

export function PersonDrawer({ personId, onClose }: { personId: number; onClose: () => void }) {
  const [state, setState] = useState<State>({ id: personId });
  const loading = state.id !== personId || (!state.person && !state.error);

  useEffect(() => {
    let live = true;
    fetch(`/api/match/people/${personId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j) => live && setState({ id: personId, person: PersonDetailSchema.parse(j) }))
      .catch((e: Error) => live && setState({ id: personId, error: e.message }));
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => {
      live = false;
      window.removeEventListener("keydown", esc);
    };
  }, [personId, onClose]);

  const p = state.id === personId ? state.person : undefined;
  return (
    <div className="fixed inset-0 z-10 flex justify-end bg-black/20" onClick={onClose}>
      <aside
        role="dialog"
        aria-label="Profile"
        onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-md space-y-5 overflow-y-auto bg-white p-6 shadow-xl"
      >
        <button
          aria-label="Close"
          onClick={onClose}
          className="float-right rounded p-1 hover:bg-black/5"
        >
          <X className="size-4" />
        </button>
        {loading && <p className="text-sm text-muted">Loading…</p>}
        {state.id === personId && state.error && (
          <p role="alert" className="text-sm text-red-600">
            Couldn&apos;t load this profile ({state.error}).
          </p>
        )}
        {p && (
          <>
            <header>
              <h2 className="text-xl font-semibold">{p.name}</h2>
              <p className="text-sm text-muted">
                {p.title} · {p.company.name}
              </p>
            </header>
            <Section title="Email">
              {p.email ? (
                <p className="flex items-center gap-2 text-sm">
                  {p.email.address} <EmailBadge status={p.email.status} />{" "}
                  <span className="text-muted">{p.email.confidence}%</span>
                </p>
              ) : (
                <EmailBadge status={undefined} />
              )}
            </Section>
            <Section title="Education">
              {p.education.length ? (
                p.education.map((e) => (
                  <p key={e.school} className="text-sm">
                    {e.school}
                    {e.degree && ` · ${e.degree}`}
                    {e.year && ` · ${e.year}`}
                  </p>
                ))
              ) : (
                <Empty />
              )}
            </Section>
            <Section title="Past companies">
              {p.pastCompanies.length ? (
                p.pastCompanies.map((c) => (
                  <p key={c.name} className="text-sm">
                    {c.name}
                    {c.role && ` · ${c.role}`}
                  </p>
                ))
              ) : (
                <Empty />
              )}
            </Section>
            <Section title="Bio">{p.bio ? <p className="text-sm">{p.bio}</p> : <Empty />}</Section>
            <Section title="Company">
              <div className="rounded-md border border-border p-3 text-sm">
                <p className="font-medium">{p.company.name}</p>
                <p className="text-muted">{p.company.oneLiner ?? "No description yet"}</p>
                <p className="mt-1 text-muted">
                  {[
                    p.company.sector,
                    p.company.stage,
                    p.company.city,
                    p.company.teamSize && `${p.company.teamSize} people`,
                    p.company.isHiring && "Hiring",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </Section>
            <Section title="Sources">
              <ul className="space-y-1 text-sm">
                {[...p.sourceUrls, p.company.sourceUrl].map((u) => (
                  <li key={u}>
                    <a
                      href={u}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 underline"
                    >
                      {new URL(u).hostname}
                      <ExternalLink className="size-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        )}
      </aside>
    </div>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-1">
    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
    {children}
  </section>
);
const Empty = () => <p className="text-sm text-muted">Nothing recorded</p>;
