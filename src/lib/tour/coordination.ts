/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// How the tour talks to the rest of the page (browser only, no React):
//
//   requestTour()                  starts the tour for the page you are on
//                                  (the footer link; TourMount listens)
//   <html data-ftp-tour="active">  present while a tour is on screen, so
//                                  that cards that appear by themselves (the
//                                  support nudge) wait
export const TOUR_ACTIVE_ATTR = "data-ftp-tour";
export const TOUR_START_EVENT = "ftp:tour-start";

export function markTourActive(on: boolean): void {
  if (on) document.documentElement.setAttribute(TOUR_ACTIVE_ATTR, "active");
  else document.documentElement.removeAttribute(TOUR_ACTIVE_ATTR);
}

export function requestTour(): void {
  window.dispatchEvent(new CustomEvent(TOUR_START_EVENT));
}
