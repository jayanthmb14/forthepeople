/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The two tours, as data. Each step points at an element by its
// `data-tour="<target>"` attribute (added to the element itself, nothing
// else changed) and takes its title and text from the page_tour messages:
//   page_tour.<kind>.<id>.title / .body
//
// If several elements carry the same target, the first one that is VISIBLE
// is used. A step whose target is missing or hidden — a section that was
// moved, the topic row on a page without one — is left out silently.
export type TourKind = "home" | "district";

export interface TourStep {
  /** Message key under page_tour.<kind>. */
  id: string;
  /** Value of the data-tour attribute to point at. */
  target: string;
}

export const HOME_STEPS: readonly TourStep[] = [
  { id: "search", target: "home-search" },
  { id: "map", target: "home-map" },
  { id: "stats", target: "home-stats" },
  { id: "india", target: "home-india" },
  { id: "language", target: "language" },
  { id: "support", target: "support" },
];

export const DISTRICT_STEPS: readonly TourStep[] = [
  { id: "place", target: "place" },
  { id: "topics", target: "district-topics" },
  { id: "verify", target: "district-verify" },
  { id: "report", target: "report" },
];

export const TOUR_STEPS: Record<TourKind, readonly TourStep[]> = {
  home: HOME_STEPS,
  district: DISTRICT_STEPS,
};

/** CSS selector for a step's candidates. */
export function tourSelector(target: string): string {
  return `[data-tour="${target}"]`;
}

/**
 * The steps whose target can be shown right now. `isAvailable` answers
 * for one target (the browser checks that a matching element is visible).
 * Order is kept; duplicate step ids are dropped.
 */
export function availableSteps(steps: readonly TourStep[], isAvailable: (target: string) => boolean): TourStep[] {
  const seen = new Set<string>();
  const out: TourStep[] = [];
  for (const s of steps) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    if (isAvailable(s.target)) out.push(s);
  }
  return out;
}
