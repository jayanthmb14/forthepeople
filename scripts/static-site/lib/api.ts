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
import { scope, type Scope } from "./request-scope";

type Handler = (req: NextRequest) => Promise<Response>;
interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}
export interface ApiEnv {
  WRITE_LIMIT?: RateLimiter;
}

const PAYMENT = ["DATABASE_URL", "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"];
export const ROUTES: Record<string, { run: Handler; needs: string[]; server?: true }> = {
  "/api/feedback": { run: feedback, needs: ["DATABASE_URL"] },
  "/api/suggestions": { run: suggestions, needs: ["DATABASE_URL"] },
  "/api/district-request": { run: districtRequest, needs: ["DATABASE_URL"] },
  "/api/features": { run: featureVote, needs: ["DATABASE_URL"] },
  "/api/payment/create-order": { run: createOrder, needs: PAYMENT },
  "/api/payment/create-subscription": { run: createSubscription, needs: PAYMENT },
  "/api/payment/verify": { run: verify, needs: PAYMENT },
  "/api/payment/verify-subscription": { run: verifySubscription, needs: PAYMENT },
  // Razorpay's servers call this one: signed, so no per-address limit.
  "/api/webhooks/razorpay": { run: razorpayWebhook, needs: ["DATABASE_URL", "RAZORPAY_WEBHOOK_SECRET"], server: true },
};

const MAX_BODY = 100_000; // bytes; the largest real one is a Razorpay event of a few KB
const HEADERS = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const refuse = (error: string, status: number, more = {}) => Response.json({ success: false, error }, { status, headers: { ...HEADERS, ...more } });

export async function api(request: Request, env: ApiEnv, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<Response | null> {
  const url = new URL(request.url);
  const route = ROUTES[url.pathname];
  if (!route) return null;
  if (request.method !== "POST") return refuse("Method not allowed", 405);

  // 503 rather than 200: Razorpay sends the event again later, and a donor is told before paying.
  const absent = route.needs.filter((name) => !process.env[name]);
  if (absent.length) {
    console.error(`[api] ${url.pathname} is not set up: ${absent.join(", ")} missing`);
    return refuse("This is temporarily unavailable. Please try again later.", 503, { "Retry-After": "3600" });
  }

  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  if (!route.server) {
    const origin = request.headers.get("origin");
    if (origin && origin !== url.origin) return refuse("Not allowed from another site", 403);
    const limit = await env.WRITE_LIMIT?.limit({ key: `${url.pathname}:${ip}` });
    if (limit && !limit.success) return refuse("Too many requests. Please wait a minute and try again.", 429, { "Retry-After": "60" });
  }

  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BODY) return refuse("Too large", 413);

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
      console.error(`[api] ${url.pathname}`, err instanceof Error ? err.message : err);
      return refuse("Internal server error", 500);
    } finally {
      // Finish the e-mails and alerts, then close the connection, after answering.
      ctx.waitUntil(Promise.allSettled(store.background).then(() => (store.db as { $disconnect(): Promise<void> } | undefined)?.$disconnect()));
    }
  });
}
