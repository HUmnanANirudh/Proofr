/** Browser helper for the service proxy at /api/<svc>/...: throws the service's own error message. */
export const jsonInit = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export async function callApi<T>(
  path: string,
  init?: RequestInit,
): Promise<{ data: T; headers: Headers }> {
  const res = await fetch(`/api${path}`, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
  return { data: body as T, headers: res.headers };
}

export const api = async <T>(path: string, init?: RequestInit) =>
  (await callApi<T>(path, init)).data;
