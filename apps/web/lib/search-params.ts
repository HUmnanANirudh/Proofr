export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export type Params = Record<string, string | undefined>;

/** Next hands pages arrays for repeated keys; the UI only ever sets one value per key. */
export async function flatParams(sp: SearchParams): Promise<Params> {
  return Object.fromEntries(
    Object.entries(await sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
}

/** `path?…` with `patch` merged over `current`; empty values drop out of the URL. */
export function withParams(path: string, current: Params, patch: Params = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...current, ...patch })) if (v) q.set(k, v);
  return q.size ? `${path}?${q}` : path;
}
