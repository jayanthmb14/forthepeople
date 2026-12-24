/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

/** "Pandavapura" + "Pandavapura" → "Pandavapura"; "Koppa" + "Maddur" → "Koppa, Maddur". */
export function placeLine(location: string | null | undefined, taluk: string | null | undefined): string {
  const loc = location?.trim() ?? "";
  const tal = taluk?.trim() ?? "";
  if (!loc || !tal) return loc || tal;
  return loc.toLowerCase().includes(tal.toLowerCase()) ? loc : `${loc}, ${tal}`;
}
