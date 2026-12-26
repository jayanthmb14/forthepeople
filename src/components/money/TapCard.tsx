/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Links and stored source texts: safeUrl, hostOf, sourceParts.

/** Make a stored URL safe to link: adds https:// when missing, rejects anything that is not http(s). */
export function safeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (!s || /\s/.test(s)) return null;
  const withProto = /^https?:\/\//i.test(s) ? s : /^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s) ? `https://${s}` : null;
  if (!withProto) return null;
  try {
    const u = new URL(withProto);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** The host name of a URL without "www." ("pmkisan.gov.in"). */
export function hostOf(url: string | null | undefined): string | null {
  const u = safeUrl(url);
  if (!u) return null;
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/**
 * A stored source like "PMAY Urban Official | https://pmay-urban.gov.in/"
 * or "https://…" or "Maharashtra Govt" → { name, url }.
 */
export function sourceParts(raw: string | null | undefined): { name: string | null; url: string | null } {
  if (!raw) return { name: null, url: null };
  const parts = raw.split("|").map((p) => p.trim()).filter(Boolean);
  let name: string | null = null;
  let url: string | null = null;
  for (const p of parts) {
    const u = /^https?:\/\//i.test(p) ? safeUrl(p) : null;
    if (u && !url) url = u;
    else if (!name) name = p;
  }
  if (!name && url) name = hostOf(url);
  return { name, url };
}
