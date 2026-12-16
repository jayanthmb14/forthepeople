/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Requests that must leave from India (Dec 2026).
//
// The site runs on Render in Singapore. From there api.data.gov.in and
// water.karnataka.gov.in stopped answering ("fetch failed"), while both
// answer normally from Mumbai. INDIA_FETCH_URL is a small Cloudflare Worker
// placed in Mumbai that passes on requests to these two sites only
// (it has its own list) and needs the CRON_SECRET bearer.
//
// Without INDIA_FETCH_URL (local development, a host in India) the request
// goes straight to the source, exactly as before.
// ═══════════════════════════════════════════════════════════

/** fetch(), sent through the Mumbai Worker when one is configured. */
export function fetchFromIndia(url: string, init: RequestInit = {}): Promise<Response> {
  const relay = process.env.INDIA_FETCH_URL;
  const secret = process.env.CRON_SECRET;
  if (!relay || !secret) return fetch(url, init);

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${secret}`);
  // A header, not a query string: the target can carry an API key.
  headers.set("X-Target-Url", url);
  return fetch(relay, { ...init, headers });
}
