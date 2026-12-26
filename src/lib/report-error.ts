/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Error reports from the browser. The address (DSN) comes only from
// NEXT_PUBLIC_SENTRY_DSN: without it nothing is loaded and nothing is sent.
// With it, the reporter is fetched after the page has loaded, without tracing
// or session replay, so it never delays a page.
let started: Promise<typeof import("@sentry/nextjs")> | null = null;

function reporter() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn || process.env.NODE_ENV !== "production") return null;
  started ??= import("@sentry/nextjs").then((Sentry) => {
    Sentry.init({ dsn, environment: process.env.NODE_ENV });
    return Sentry;
  });
  return started;
}

/** Sends one error; does nothing when no address is set. */
export function reportError(error: unknown): void {
  reporter()?.then((s) => s.captureException(error)).catch(() => {});
}

/** Starts reporting once the page is loaded, and sends what broke before that. */
export function startErrorReports(): void {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.NODE_ENV !== "production") return;
  const early: unknown[] = [];
  const keep = (e: ErrorEvent | PromiseRejectionEvent) => void early.push("reason" in e ? e.reason : (e.error ?? e.message));
  window.addEventListener("error", keep);
  window.addEventListener("unhandledrejection", keep);
  const start = () =>
    setTimeout(() => {
      reporter()
        ?.then((s) => {
          window.removeEventListener("error", keep);
          window.removeEventListener("unhandledrejection", keep);
          early.forEach((e) => s.captureException(e));
        })
        .catch(() => {});
    }, 2000);
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
