// Types for worker.js, so tests can import it under tsc.
export function findTarget(method: string, target: string): { timeoutMs?: number } | null;
export function isAllowed(method: string, target: string): boolean;
declare const worker: { fetch(req: Request, env: { INDIA_FETCH_SECRET?: string; CRON_SECRET?: string }): Promise<Response> };
export default worker;
