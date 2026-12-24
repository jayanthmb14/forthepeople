/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// AGMARKNET's commodity names, written the way people write them:
// "Cucumbar(Kheera)" → "Cucumber (Kheera)". Only spelling, spaces and
// brackets change; the local name in brackets stays, and a name we do not
// know is shown as published. The stored rows are never touched.

/** AGMARKNET's own misspellings → the usual spelling (whole words only). */
const SPELLING: ReadonlyArray<[RegExp, string]> = [
  [/\bCucumbar\b/gi, "Cucumber"],
  [/\bCorriander\b/gi, "Coriander"],
  [/\bRaddish\b/gi, "Radish"],
  [/\bCummin\b/gi, "Cumin"],
  [/\bPegeon\b/gi, "Pigeon"],
  [/\bRidgeguard\b/gi, "Ridge gourd"],
  [/\bSnakeguard\b/gi, "Snake gourd"],
  [/\bAshgourd\b/gi, "Ash gourd"],
  [/\bLilly\b/gi, "Lily"],
  [/\bAnthorium\b/gi, "Anthurium"],
  [/\bWater Melon\b/gi, "Watermelon"],
  [/\bGround Nut\b/gi, "Groundnut"],
];

export function cropName(raw: string): string {
  let s = raw.replace(/\s+/g, " ").trim();
  for (const [from, to] of SPELLING) s = s.replace(from, to);
  return s
    .replace(/\s*\(\s*/g, " (")
    .replace(/\s*\)/g, ")")
    .replace(/\)(?=[^\s),/])/g, ") ")
    .replace(/\){2,}/g, ")")
    .replace(/,(?=\S)/g, ", ")
    .trim();
}

/** "Gur (Jaggery)" → "gur-jaggery": the key of a crop under page_crop-names "name.*" (Hindi and Kannada names). */
export function cropKey(name: string): string {
  return (cropName(name).toLowerCase().match(/[a-z0-9]+/g) ?? []).join("-");
}

/** Does the search text match a crop, by the name on the page or by its English name? */
export function cropMatches(query: string, ...names: string[]): boolean {
  const q = query.trim().toLowerCase();
  return q === "" || names.some((n) => n.toLowerCase().includes(q));
}
