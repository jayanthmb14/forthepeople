/** Stands in for src/lib/background.ts on Cloudflare, where unfinished work is dropped unless it is registered. */
import { errorSummary } from "@/lib/error-summary";
import { scope } from "./request-scope";

export function inBackground(work: Promise<unknown>): void {
  const quiet = work.catch((err) => console.error("[background]", errorSummary(err)));
  scope.getStore()?.background.push(quiet);
}
