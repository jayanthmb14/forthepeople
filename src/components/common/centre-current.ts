/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

/** Scroll a sideways list so its [aria-current] item is in view. Never moves the page. */
export function centreCurrent(list: HTMLElement | null): void {
  const el = list?.querySelector<HTMLElement>("[aria-current]");
  if (!list || !el) return;
  list.scrollLeft = el.offsetLeft - list.offsetLeft - (list.clientWidth - el.clientWidth) / 2;
}
