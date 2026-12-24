/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Forms and donations on Cloudflare: the site's own route handlers, unchanged,
 * behind a rate limit. Only what is listed here can be reached; the admin and
 * data-job routes are not part of this Worker at all.
 */
import { NextRequest } from "next/server";
import { POST as districtRequest } from "@/app/api/district-request/route";
import { POST as featureVote } from "@/app/api/features/route";
import { POST as feedback } from "@/app/api/feedback/route";
import { POST as createOrder } from "@/app/api/payment/create-order/route";
import { POST as createSubscription } from "@/app/api/payment/create-subscription/route";
import { POST as verify } from "@/app/api/payment/verify/route";
import { POST as verifySubscription } from "@/app/api/payment/verify-subscription/route";
import { POST as suggestions } from "@/app/api/suggestions/route";
import { POST as razorpayWebhook } from "@/app/api/webhooks/razorpay/route";
import { errorSummary } from "@/lib/error-summary";
import { visitorAddress } from "@/lib/rate-limit";
import { scope, type Scope } from "./request-scope";

type Handler = (req: NextRequest) => Promise<Response>;
interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}
export interface ApiEnv {
  WRITE_LIMIT?: RateLimiter;
}

// What the hourly limits need: the store that counts, and the key that hides the address.
const LIMITS = ["STATE_STORE", "VOTE_IP_SALT"];
const FORM = ["DATABASE_URL", ...LIMITS];
const PAYMENT = [...FORM, "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"];
export const ROUTES: Record<string, { run: Handler; needs: string[]; server?: true }> = {
  "/api/feedback": { run: feedback, needs: FORM },
  "/api/suggestions": { run: suggestions, needs: FORM },
  "/api/district-request": { run: districtRequest, needs: FORM },
  "/api/features": { run: featureVote, needs: FORM },
  "/api/payment/create-order": { run: createOrder, needs: PAYMENT },
  "/api/payment/create-subscription": { run: createSubscription, needs: PAYMENT },
  "/api/payment/verify": { run: verify, needs: PAYMENT },
  "/api/payment/verify-subscription": { run: verifySubscription, needs: PAYMENT },
  // Razorpay's servers call this one: signed, so no per-address limit.
  "/api/webhooks/razorpay": { run: razorpayWebhook, needs: ["DATABASE_URL", "RAZORPAY_WEBHOOK_SECRET"], server: true },
};

// Bytes. The longest form is 2,000 characters of feedback (6 KB in Kannada or
// Hindi); a Razorpay event is a few KB.
const MAX_VISITOR_BODY = 10_000;
const MAX_EVENT_BODY = 100_000;
const HEADERS = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const refuse = (error: string, status: number, more = {}) => Response.json({ success: false, error }, { status, headers: { ...HEADERS, ...more } });
const unavailable = () => refuse("This is temporarily unavailable. Please try again later.", 503, { "Retry-After": "3600" });

/** The body, or null as soon as it is longer than `max`: the rest is never held in memory. */
async function readUpTo(request: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  for (let next = await reader?.read(); reader && next && !next.done; next = await reader.read()) {
    size += next.value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    parts.push(next.value);
  }
  const body = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    body.set(part, at);
    at += part.byteLength;
  }
  return body;
}

export async function api(request: Request, env: ApiEnv, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<Response | null> {
  const url = new URL(request.url);
  const route = ROUTES[url.pathname];
  if (!route) return null;
  if (request.method !== "POST") return refuse("Method not allowed", 405);

  // 503 rather than 200: Razorpay sends the event again later, and a donor is told before paying.
  const absent = route.needs.filter((name) => !process.env[name]);
  if (absent.length) {
    console.error(`[api] ${url.pathname} is not set up: ${absent.join(", ")} missing`);
    return unavailable();
  }

  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  if (!route.server) {
    const origin = request.headers.get("origin");
    if (origin && origin !== url.origin) return refuse("Not allowed from another site", 403);
    // No limiter, no writes: a lost binding must not leave the forms open.
    if (!env.WRITE_LIMIT) {
      console.error("[api] the WRITE_LIMIT binding is missing");
      return unavailable();
    }
    const limit = await env.WRITE_LIMIT.limit({ key: `${url.pathname}:${visitorAddress(ip)}` });
    if (!limit.success) return refuse("Too many requests. Please wait a minute and try again.", 429, { "Retry-After": "60" });
  }

  // The header first, so a large body is not read; it can be absent, so count while reading.
  const maxBody = route.server ? MAX_EVENT_BODY : MAX_VISITOR_BODY;
  if (Number(request.headers.get("content-length")) > maxBody) return refuse("Too large", 413);
  const body = await readUpTo(request, maxBody);
  if (!body) return refuse("Too large", 413);

  // The address Cloudflare saw replaces whatever the visitor claimed.
  const headers = new Headers(request.headers);
  headers.set("x-forwarded-for", ip);
  headers.delete("x-real-ip");
  const store: Scope = { waitUntil: (p) => ctx.waitUntil(p), background: [] };
  return scope.run(store, async () => {
    try {
      const res = await route.run(new NextRequest(request.url, { method: "POST", headers, body }));
      const out = new Response(res.body, res);
      for (const [k, v] of Object.entries(HEADERS)) out.headers.set(k, v);
      return out;
    } catch (err) {
      console.error(`[api] ${url.pathname}`, errorSummary(err));
      return refuse("Internal server error", 500);
    } finally {
      // Finish the e-mails and alerts, then close the connection, after answering.
      ctx.waitUntil(Promise.allSettled(store.background).then(() => (store.db as { $disconnect(): Promise<void> } | undefined)?.$disconnect()));
    }
  });
}
