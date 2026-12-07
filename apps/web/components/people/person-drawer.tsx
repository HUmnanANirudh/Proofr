import { ExternalLink } from "lucide-react";
import { EmailBadge } from "@/components/shared/email-badge";
import { DrawerShell } from "@/components/people/drawer-shell";
import { Notice } from "@/components/ui/page";
import { getPerson } from "@/lib/clients";

/** Server-rendered profile, opened by `?person=<id>` on the People page. */
export async function PersonDrawer({ id, closeHref }: { id: number; closeHref: string }) {
  const p = await getPerson(id).catch(() => null);
  if (!p)
    return (
      <DrawerShell closeHref={closeHref}>
        <Notice ok={false}>We couldn&apos;t load this profile. Close this and try again.</Notice>
      </DrawerShell>
    );
  return (
    <DrawerShell closeHref={closeHref} label={`${p.name}'s profile`}>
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
    </DrawerShell>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-1.5">
    <h3 className="text-sm font-semibold">{title}</h3>
    {children}
  </section>
);
const Empty = () => <p className="text-sm text-muted">We don&apos;t have this yet.</p>;
