/**
 * What one request needs while the site's own route code runs on Cloudflare:
 * its database connection and a way to finish work after answering. A socket
 * opened for one request cannot be used by another there.
 */
import { AsyncLocalStorage } from "node:async_hooks";

export interface Scope {
  waitUntil(work: Promise<unknown>): void;
  background: Promise<unknown>[];
  db?: unknown;
}

export const scope = new AsyncLocalStorage<Scope>();
