/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Official addresses that have closed or moved but are still stored with our
// records. Each was opened on 25 Dec 2026: the old one does not answer, the
// new one is the same office's own site. null = no replacement is known, so
// the page shows the text without a link.

const MOVED: [old: RegExp, now: string | null][] = [
  [/^(https?:\/\/)?(www\.)?pmayg\.nic\.in(\/|$)/i, "https://pmayg.dord.gov.in"],
  [/^(https?:\/\/)?(www\.)?nrega\.nic\.in(\/|$)/i, "https://nrega.dord.gov.in"],
  [/^https?:\/\/nrega\.dord\.gov\.in\/MGNREGA_new\//i, "https://nrega.dord.gov.in"],
  [/^https?:\/\/censusindia\.gov\.in\/nada\/index\.php\/catalog\/42571$/i, "https://censusindia.gov.in"],
  [/^https:\/\/en\.wikipedia\.org\/wiki\/(H\._R\._Leelavathi|Puttaraju)$/, null],
];

/** The address to link to: the stored one, or where that office is now. */
export function workingLink(url: string | null): string | null {
  if (!url) return url;
  const moved = MOVED.find(([old]) => old.test(url.trim()));
  return moved ? moved[1] : url;
}
