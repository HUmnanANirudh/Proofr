"use client";

import { ExternalLink, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PersonDetailSchema, type PersonDetail } from "@coldmail/shared";
import { EmailBadge } from "@/components/email-badge";
import { Notice } from "@/components/ui/page";
import { api } from "@/lib/api";

type State = { id: number; person?: PersonDetail; error?: string };

/** A native <dialog>: focus is trapped, Esc closes, and the page behind is inert. */
export function PersonDrawer({ personId, onClose }: { personId: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>({ id: personId });
  const current = state.id === personId ? state : { id: personId };

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  useEffect(() => {
    let live = true;
    api(`/match/people/${personId}`)
      .then((j) => live && setState({ id: personId, person: PersonDetailSchema.parse(j) }))
      .catch((e: Error) => live && setState({ id: personId, error: e.message }));
    return () => {
      live = false;
    };
  }, [personId]);

  const p = current.person;
  return (
    <dialog
      ref={ref}
      aria-label={p ? `${p.name}'s profile` : "Profile"}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-surface p-0 text-foreground shadow-2xl"
    >
      <div className="space-y-6 p-6">
        <button
          aria-label="Close"
          onClick={() => ref.current?.close()}
          className="float-right rounded-lg p-2 hover:bg-foreground/5"
        >
          <X className="size-4" />
        </button>
        {!p && !current.error && (
          <div aria-busy="true" className="h-40 animate-pulse rounded-xl bg-foreground/5" />
        )}
        {current.error && (
          <Notice ok={false}>
            We couldn&apos;t load this profile ({current.error}). Close this and try again.
          </Notice>
        )}
        {p && (
          <>
            <header>
              <h2 className="text-2xl font-semibold tracking-tight">{p.name}</h2>
              <p className="text-muted">{[p.title, p.company.name].filter(Boolean).join(" at ")}</p>
            </header>
            <Section title="Their email">
              {p.email ? (
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="break-all">{p.email.address}</span>{" "}
                  <EmailBadge status={p.email.status} />
                </p>
              ) : (
                <EmailBadge status={undefined} />
              )}
            </Section>
            <Section title="Where they studied">
              {p.education.length ? (
                p.education.map((e) => (
                  <p key={e.school} className="text-sm">
                    {[e.school, e.degree, e.year].filter(Boolean).join(" · ")}
                  </p>
                ))
              ) : (
                <Empty />
              )}
            </Section>
            <Section title="Where they've worked">
              {p.pastCompanies.length ? (
                p.pastCompanies.map((c) => (
                  <p key={c.name} className="text-sm">
                    {[c.name, c.role].filter(Boolean).join(" · ")}
                  </p>
                ))
              ) : (
                <Empty />
              )}
            </Section>
            <Section title="About them">
              {p.bio ? <p className="text-pretty text-sm leading-relaxed">{p.bio}</p> : <Empty />}
            </Section>
            <Section title="Their company">
              <div className="rounded-xl border border-border p-4 text-sm">
                <p className="font-medium">{p.company.name}</p>
                <p className="mt-0.5 text-muted">{p.company.oneLiner ?? "No description yet"}</p>
                <p className="mt-2 text-muted">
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
            <Section title="Where we found this">
              <ul className="space-y-1 text-sm">
                {[...new Set([...p.sourceUrls, p.company.sourceUrl])].map((u) => (
                  <li key={u}>
                    <a
                      href={u}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-primary underline underline-offset-2"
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
      </div>
    </dialog>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-1.5">
    <h3 className="text-sm font-semibold">{title}</h3>
    {children}
  </section>
);
const Empty = () => <p className="text-sm text-muted">We don&apos;t have this yet.</p>;
