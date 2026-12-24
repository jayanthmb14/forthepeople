/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Requests that must leave from India (Dec 2026).
//
// Some government sites do not answer from outside India: from Render in
// Singapore api.data.gov.in and water.karnataka.gov.in stopped answering
// ("fetch failed"), and MGNREGA, UDISE+ and several exam bodies refuse or
// time out. INDIA_FETCH_URL is a small Cloudflare Worker placed in Mumbai
// (scripts/india-fetch/) that passes on the requests on its own closed list
// and needs the INDIA_FETCH_SECRET bearer (older set-ups: CRON_SECRET).
//
// Without INDIA_FETCH_URL (local development, a host in India) the request
// goes straight to the source, exactly as before.
// ═══════════════════════════════════════════════════════════

/**
 * Hosts fetchSource() sends through the relay without being asked. A new
 * address on one of them must also be added to scripts/india-fetch/worker.js.
 */
const INDIA_HOSTS = new Set([
  "mnregaweb4.dord.gov.in",
  "api.udiseplus.gov.in",
  "ssc.gov.in",
  "tnpsc.gov.in",
  "kpsc.karnataka.gov.in",
  "cetonline.karnataka.gov.in",
]);

export function needsIndia(url: string): boolean {
  return INDIA_HOSTS.has(new URL(url).hostname);
}

const relaySecret = () => process.env.INDIA_FETCH_SECRET || process.env.CRON_SECRET;

export function indiaRelayConfigured(): boolean {
  return Boolean(process.env.INDIA_FETCH_URL && relaySecret());
}

/** fetch(), sent through the Mumbai Worker when one is configured. */
export function fetchFromIndia(url: string, init: RequestInit = {}): Promise<Response> {
  const relay = process.env.INDIA_FETCH_URL;
  const secret = relaySecret();
  if (!relay || !secret) return fetch(url, init);

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${secret}`);
  // A header, not a query string: the target can carry an API key.
  headers.set("X-Target-Url", url);
  return fetch(relay, { ...init, headers });
}
