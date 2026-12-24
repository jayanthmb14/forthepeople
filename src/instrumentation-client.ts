/**
 * Runs in the browser before the app starts (Next.js loads it by its name).
 * Error reports start after the page has loaded, and only when
 * NEXT_PUBLIC_SENTRY_DSN is set: see src/lib/report-error.ts.
 */
import { startErrorReports } from "@/lib/report-error";

startErrorReports();
