/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */
import { redis } from "./redis";
import { createHmac, randomBytes } from "crypto";

/**
 * Extract the client IP from a request (x-forwarded-for first, then x-real-ip).
 * Accepts both `Request` and `NextRequest` (which extends `Request`).
 *
 * On Vercel the platform overwrites `x-forwarded-for` with the real client IP,
 * so a caller cannot spoof it to dodge a limiter.
 */
export function getClientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

/**
 * Same as getClientIp() but for the `headers()` object you get inside a
 * Server Action or a server component (no Request object there).
 */
export function getClientIpFromHeaders(h: { get(name: string): string | null }): string {
  return (
    h.get("cf-connecting-ip") ||
    h.get("x-forwarded-for")?.split(",")[0].trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}

/**
 * The part of an address that stands for one visitor. A home or phone gets a
 * whole IPv6 /64 and can use a new address for every request, so an IPv6
 * address is cut to its /64; IPv4 (also in its ::ffff: form) stays whole.
 */
export function visitorAddress(ip: string): string {
  const address = ip.trim().toLowerCase().split("%")[0];
  const v4 = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) return v4[1];
  if (!address.includes(":")) return address;
  const [left, right] = address.split("::");
  const head = left ? left.split(":") : [];
  const tail = right ? right.split(":") : [];
  const groups = right === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), ...tail];
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":")}::/64`;
}

/**
 * Without VOTE_IP_SALT the key is made up per process: counters and votes then
 * do not match after a restart, but no address can be worked out from a value
 * published in the source. The live Worker refuses to run without the real one.
 */
let ownSalt: string | undefined;
const salt = () => process.env.VOTE_IP_SALT || (ownSalt ??= randomBytes(32).toString("hex"));

/**
 * A keyed code (HMAC-SHA256) for a visitor, so a raw address is never stored
 * and cannot be recovered without the key. `extra` narrows it further: the
 * browser for one vote per device, the day for a code that changes daily.
 */
export function hashIp(ip: string, ...extra: string[]): string {
  return createHmac("sha256", salt()).update([visitorAddress(ip), ...extra].join("\n")).digest("hex").slice(0, 32);
}

/** Clear a rate-limit counter (e.g. on a successful admin login). Best-effort. */
export async function resetRateLimit(identifier: string): Promise<void> {
  if (!redis) return;
  try {
    await redis.del(`rate:${identifier}`);
  } catch {
    // non-fatal
  }
}

export interface RateLimitOptions {
  /**
   * When true, an outage of the counter store DENIES the request.
   *
   * Use this for anything that guards a credential check (admin login, TOTP,
   * header auth, 2FA recovery). For public features like feedback or votes the
   * default (fail open) is the better trade-off: a Redis blip should not take
   * citizen features down, but it must never open the admin door.
   */
  failClosed?: boolean;
}

export interface RateLimitResult {
  /** True when the caller is still within the limit. */
  success: boolean;
  /** Requests left in the current window (0 when denied). */
  remaining: number;
  /**
   * True when Redis was unreachable and the result came from the
   * fail-open/fail-closed policy rather than a real counter. Useful for logs.
   */
  degraded?: boolean;
}

/**
 * Add one to a counter that ends after `window` seconds. The end is stored
 * before the first count: counting first and setting the end afterwards leaves
 * a counter that never ends, and so a visitor shut out for good, whenever the
 * second call fails.
 */
export async function countWithin(store: NonNullable<typeof redis>, key: string, window: number): Promise<number> {
  await store.set(key, 0, { nx: true, ex: window });
  return store.incr(key);
}

/**
 * Simple fixed-window rate limiter using Upstash Redis.
 *
 * Default behaviour on a Redis outage is "allow" (fail open). Pass
 * `{ failClosed: true }` to deny instead — required for every auth-sensitive
 * limiter (see RateLimitOptions).
 *
 * @param identifier - unique key (e.g. hashed IP + route)
 * @param limit      - max requests per window (default: 60)
 * @param window     - window size in seconds (default: 60)
 * @param options    - { failClosed } — see above
 */
export async function rateLimit(
  identifier: string,
  limit: number = 60,
  window: number = 60,
  options: RateLimitOptions = {}
): Promise<RateLimitResult> {
  const failClosed = options.failClosed === true;

  // Redis not configured at all (REDIS_URL / REDIS_TOKEN missing).
  if (!redis) {
    if (failClosed) {
      console.warn(
        JSON.stringify({ event: "rate_limit_fail_closed", identifier, reason: "redis_unconfigured" })
      );
      return { success: false, remaining: 0, degraded: true };
    }
    return { success: true, remaining: limit, degraded: true };
  }

  const key = `rate:${identifier}`;
  try {
    const current = await countWithin(redis, key, window);
    return {
      success: current <= limit,
      remaining: Math.max(0, limit - current),
    };
  } catch {
    // Redis error (network, auth, quota). Apply the policy the caller chose.
    if (failClosed) {
      console.warn(
        JSON.stringify({ event: "rate_limit_fail_closed", identifier, reason: "redis_error" })
      );
      return { success: false, remaining: 0, degraded: true };
    }
    return { success: true, remaining: limit, degraded: true };
  }
}
