/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Links from stored text for the police page: tel: and a map search.

/**
 * A tel: link from a stored phone number, or null when there is no usable
 * number. Only the first number is used when several are written
 * together ("0821-2443344 / 2443355").
 */
export function telHref(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const first = phone.split(/[,/;]|\bor\b/i)[0] ?? "";
  const digits = first.replace(/[^\d+]/g, "");
  return digits.replace(/\D/g, "").length >= 3 ? `tel:${digits}` : null;
}

/** A map search link: exact point when we have it, else the name and address. */
export function mapsHref({ lat, lng, query }: { lat?: number | null; lng?: number | null; query: string }): string {
  const q = lat != null && lng != null ? `${lat},${lng}` : query;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
