/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// How a page reads our own data addresses (/api/…). One rule for all:
//   • the address is the React Query key, so a file is read once however many
//     parts of a page need it, and two districts can never mix;
//   • a missing file or an HTML error page throws, so a page says "could not
//     load" and never "no data".
// The server puts a page's data in the same places (src/lib/page-data.ts).

/** Data files are published every few hours: once read, they stay good for a visit. */
export const API_STALE_MS = 10 * 60_000;

/** JSON from one of our addresses; throws on a failed or non-JSON answer. */
export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("json")) throw new Error("the answer is not JSON");
  return (await res.json()) as T;
}

/** An address with its parameters in a fixed order; empty ones are left out. */
export function apiUrl(path: string, params: Record<string, string | number | undefined | null> = {}): string {
  const q = new URLSearchParams();
  for (const k of Object.keys(params).sort()) {
    const v = params[k];
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}

/** A place to read from: an address, and optionally the part of the answer that is kept. */
export interface PageQuery<T = unknown> {
  url: string;
  /** Names `pick` in the key, e.g. "related:crops:5". */
  part?: string;
  pick?: (body: never) => T;
}

export function apiKey(q: PageQuery): readonly unknown[] {
  return q.part ? ["api", q.url, q.part] : ["api", q.url];
}

/** Options for useQuery: `useQuery(apiQuery<Payload>(url))`. */
export function apiQuery<T>(query: string | PageQuery<T>) {
  const q: PageQuery<T> = typeof query === "string" ? { url: query } : query;
  return {
    queryKey: apiKey(q),
    queryFn: async ({ signal }: { signal?: AbortSignal }): Promise<T> => {
      const body = await fetchJson<unknown>(q.url, { signal });
      return q.pick ? q.pick(body as never) : (body as T);
    },
    staleTime: API_STALE_MS,
  };
}
