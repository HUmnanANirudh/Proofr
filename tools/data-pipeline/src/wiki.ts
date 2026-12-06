export type Summary = { title: string; extract: string; url: string };

/** Wikipedia REST summary. Returns null for missing pages and disambiguation pages. */
export async function summary(title: string): Promise<Summary | null> {
  const res = await fetch(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
    {
      headers: {
        "User-Agent": "coldmail-student-project (reads public Wikipedia summaries, 1 req/s)",
      },
    },
  );
  if (!res.ok) return null;
  const j = (await res.json()) as {
    type?: string;
    title?: string;
    extract?: string;
    content_urls?: { desktop?: { page?: string } };
  };
  if (j.type !== "standard" || !j.extract || !j.content_urls?.desktop?.page) return null;
  return { title: j.title ?? title, extract: j.extract, url: j.content_urls.desktop.page };
}

export const firstSentence = (s: string, max = 200) => {
  const one = (/^.*?[.!?](?=\s|$)/.exec(s)?.[0] ?? s).trim();
  return one.length > max ? `${one.slice(0, max - 1).trimEnd()}…` : one;
};

/** A founder is only kept if their own summary mentions the company, so a wrong name or page is dropped, not shown. */
export const mentions = (extract: string, names: string[]) =>
  names.some((n) => n && extract.toLowerCase().includes(n.toLowerCase()));
