export type Founder = { name: string; title: string; bio: string; linkedin_url: string };
export const FOUNDER_COLUMNS = [
  "company_source_url",
  "name",
  "title",
  "bio",
  "linkedin_url",
] as const;
export type FounderRow = Record<(typeof FOUNDER_COLUMNS)[number], string>;

const unescapeHtml = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** Active founders from the Inertia `data-page` JSON on a YC company page. Never throws on odd pages. */
export function parseFounders(html: string): Founder[] {
  const m = /data-page="([^"]+)"/.exec(html);
  if (!m?.[1]) return [];
  try {
    const page = JSON.parse(unescapeHtml(m[1])) as {
      props?: { company?: { founders?: Record<string, unknown>[] } };
    };
    return (page.props?.company?.founders ?? [])
      .filter((f) => f.is_active !== false && typeof f.full_name === "string")
      .map((f) => ({
        name: f.full_name as string,
        title: typeof f.title === "string" ? f.title : "",
        bio: typeof f.founder_bio === "string" ? f.founder_bio : "",
        linkedin_url: typeof f.linkedin_url === "string" ? f.linkedin_url : "",
      }));
  } catch {
    return [];
  }
}
