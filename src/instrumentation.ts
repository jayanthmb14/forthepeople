/**
 * Sentry server + edge runtime initialization.
 *
 * Loaded automatically by Next.js 16 via the instrumentation hook.
 * Replaces the deprecated `sentry.{server,edge}.config.ts` files —
 * Sentry SDK v10 + Next.js 16 only auto-load init from
 * `instrumentation.ts` / `instrumentation-client.ts`.
 * The address comes only from NEXT_PUBLIC_SENTRY_DSN; without it nothing starts.
 */
import * as Sentry from "@sentry/nextjs";

export function register() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn || process.env.NODE_ENV !== "production") return;
  Sentry.init({ dsn, tracesSampleRate: 0, environment: process.env.NODE_ENV });
}

export const onRequestError = Sentry.captureRequestError;
