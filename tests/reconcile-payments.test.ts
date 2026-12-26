/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Without a webhook the wall drifted: payments never recorded, monthly
// supporters vanishing or staying after cancelling (Dec 2026 review). The
// reconcile job and the webhook now follow Razorpay's own dates. Razorpay
// and the database are in-memory fakes; nothing leaves the process.
import { createHmac } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
let rows: Row[] = [];
let checkouts: Row[] = [];
let nextId = 1;

/** Just enough of Prisma's `where` for these queries. */
function matches(row: Row, where: Row): boolean {
  return Object.entries(where).every(([key, want]) => {
    if (key === "OR") return (want as Row[]).some((w) => matches(row, w));
    const have = row[key];
    if (want && typeof want === "object") {
      const w = want as { equals?: string; endsWith?: string; gte?: Date; lte?: Date; lt?: Date };
      if (w.lt) return have instanceof Date && have < w.lt;
      if (w.gte && w.lte) return have instanceof Date && have >= w.gte && have <= w.lte;
      if (w.equals !== undefined) return String(have ?? "").toLowerCase() === w.equals.toLowerCase();
      if (w.endsWith !== undefined) return String(have ?? "").endsWith(w.endsWith);
    }
    return have === want;
  });
}
const insert = (data: Row) => {
  const row = { id: `row${nextId++}`, source: "razorpay", expiresAt: null, badgeLevel: null, ...data };
  rows.push(row);
  return row;
};
const supporter = {
  findFirst: async ({ where }: { where: Row }) => rows.find((r) => matches(r, where)) ?? null,
  findUnique: async ({ where }: { where: Row }) => rows.find((r) => matches(r, where)) ?? null,
  findMany: async ({ where }: { where: Row }) => rows.filter((r) => matches(r, where)),
  create: async ({ data }: { data: Row }) => insert(data),
  update: async ({ where, data }: { where: Row; data: Row }) => Object.assign(rows.find((r) => matches(r, where))!, data),
  updateMany: async () => ({ count: 0 }),
  upsert: async ({ where, create, update }: { where: Row; create: Row; update: Row }) => {
    const row = rows.find((r) => matches(r, where));
    return row ? Object.assign(row, update) : insert(create);
  },
};
const contribution = {
  findFirst: async ({ where }: { where: Row }) => checkouts.find((r) => matches(r, where)) ?? null,
  count: async ({ where }: { where: Row }) => checkouts.filter((r) => matches(r, where)).length,
  deleteMany: async ({ where }: { where: Row }) => {
    const before = checkouts.length;
    checkouts = checkouts.filter((r) => !matches(r, where));
    return { count: before - checkouts.length };
  },
};
/** The places in the database: district d1 in state s1. */
const place = (known: string) => ({ findUnique: async ({ where }: { where: Row }) => (where.id === known ? { id: known, stateId: "s1" } : null) });
const db = { supporter, contribution, district: place("d1"), state: place("s1") };
vi.mock("@/lib/db", () => ({ prisma: db, default: db }));
vi.mock("@/lib/redis", () => ({ redis: null, default: null }));
vi.mock("@/lib/admin-alerts", () => ({ alertPaymentReceived: async () => {} }));
vi.mock("@/lib/background", () => ({ inBackground: () => {} }));

const { reconcilePayments } = await import("@/lib/reconcile-payments");
const { recordOneTimePayment } = await import("@/lib/record-supporter-payment");
const { capturedPaymentFromRazorpay, subscriptionExpiry, subscriptionState, SUBSCRIPTION_GRACE_DAYS } = await import("@/lib/supporter-payment");
const { POST: webhook } = await import("@/app/api/webhooks/razorpay/route");
const { POST: verifySubscription } = await import("@/app/api/payment/verify-subscription/route");

const DAY = 24 * 60 * 60;
const NOW = new Date("2026-12-24T00:00:00.000Z");
const NOW_S = NOW.getTime() / 1000;
const END = NOW_S + 20 * DAY;
const END_WITH_GRACE = new Date((END + SUBSCRIPTION_GRACE_DAYS * DAY) * 1000);

const payment = (id: string, extra: Row = {}): Row => ({
  id, status: "captured", amount: 50_000, currency: "INR", order_id: `order_${id}`,
  created_at: NOW_S - 5 * DAY, notes: [], ...extra,
});
const subscription = (extra: Row = {}): Row => ({
  id: "sub_1", status: "active", paid_count: 1, current_end: END, created_at: NOW_S - 10 * DAY,
  notes: { platform: "forthepeople.in", name: "Asha Rao", tier: "district", amount: "99", districtId: "d1", stateId: "s1" },
  ...extra,
});

let payments: Row[] = [];
let subscriptions: Row[] = [];
let orders: Record<string, Row> = {};
const calls: string[] = [];
const fakeFetch = vi.fn(async (input: string, init?: RequestInit) => {
  expect(init?.method ?? "GET").toBe("GET");
  const url = new URL(input);
  calls.push(url.pathname);
  const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
  const [, , resource, id] = url.pathname.split("/");
  if (resource === "orders") return reply(orders[id] ?? { notes: [] });
  if (resource === "subscriptions" && id) return reply(subscriptions.find((s) => s.id === id));
  const list = resource === "payments" ? payments : subscriptions;
  const skip = Number(url.searchParams.get("skip"));
  return reply({ items: list.slice(skip, skip + Number(url.searchParams.get("count"))) });
});
vi.stubGlobal("fetch", fakeFetch);
vi.stubEnv("RAZORPAY_KEY_ID", "test_key");
vi.stubEnv("RAZORPAY_KEY_SECRET", "test_secret");
vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "test_hook");
afterAll(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

beforeEach(() => {
  rows = [];
  checkouts = [];
  payments = [];
  subscriptions = [];
  orders = {};
  calls.length = 0;
});

const run = () => reconcilePayments({ days: 35, now: NOW });

describe("one-time payments", () => {
  it("records a missed payment once, with the checkout's name and the day it was paid", async () => {
    checkouts = [{ razorpayOrderId: "order_pay_1", name: "Ravi Kumar", isPublic: true, tier: "custom", message: null, email: null }];
    payments = [payment("pay_1")];
    expect((await run()).payments.recorded).toBe(1);
    expect((await run()).payments).toMatchObject({ recorded: 0, alreadyThere: 1 });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "Ravi Kumar", amount: 500, createdAt: new Date((NOW_S - 5 * DAY) * 1000) });
  });

  it("takes only forthepeople.in payments: by payment notes or order notes", async () => {
    payments = [payment("a", { notes: { platform: "forthepeople.in" } }), payment("b"), payment("c")];
    orders = { order_b: { notes: { platform: "forthepeople.in" } } };
    expect((await run()).payments).toMatchObject({ recorded: 2, notOurs: 1 });
    // No checkout: hidden, and no name made up from contact details.
    expect(rows.every((r) => r.isPublic === false && r.name === "Supporter")).toBe(true);
  });

  it("skips monthly debits, refunds, failures, and what was typed in by hand", async () => {
    const ours = { platform: "forthepeople.in" };
    insert({ source: "manual", isRecurring: false, amount: 500, email: "a@example.test", paymentId: "manual_1", createdAt: new Date((NOW_S - 6 * DAY) * 1000) });
    payments = [
      payment("inv", { invoice_id: "inv_1", notes: ours }),
      payment("ref", { amount_refunded: 100, notes: ours }),
      payment("fail", { status: "failed", notes: ours }),
      payment("mandate", { notes: { ...ours, tier: "district" } }),
      payment("hand", { email: "A@example.test", notes: ours }),
    ];
    expect((await run()).payments).toMatchObject({ recorded: 0, skipped: 4, review: 1 });
    expect(rows).toHaveLength(1);
  });

  it("takes a gift refunded in full off the wall, and a repeated checkout does not bring it back", async () => {
    checkouts = [{ razorpayOrderId: "order_pay_1", name: "Ravi Kumar", isPublic: true, tier: "custom", message: null, email: null }];
    payments = [payment("pay_1")];
    await run();
    payments = [payment("pay_1", { amount_refunded: 20_000 })];
    expect((await run()).payments.refunded).toBe(0);
    expect(rows[0].status).toBe("success");
    payments = [payment("pay_1", { status: "refunded", amount_refunded: 50_000 })];
    expect((await run()).payments.refunded).toBe(1);
    expect(rows[0].status).toBe("refunded");
    expect((await run()).payments.refunded).toBe(0);
    expect(await recordOneTimePayment(capturedPaymentFromRazorpay(payment("pay_1")))).toBe(false);
    expect(rows[0].status).toBe("refunded");
  });

  it("leaves a monthly supporter alone when the mandate's test charge is refunded", async () => {
    insert({ paymentId: "pay_m", isRecurring: true, status: "success", razorpaySubscriptionId: "sub_1" });
    payments = [payment("pay_m", { status: "refunded", amount_refunded: 50_000 })];
    expect((await run()).payments.refunded).toBe(0);
    expect(rows[0].status).toBe("success");
  });

  it("deletes checkouts never paid once no payment for them can be read any more", async () => {
    const at = (days: number) => new Date((NOW_S - days * DAY) * 1000);
    checkouts = [
      { status: "created", createdAt: at(101) },
      { status: "created", createdAt: at(89) },
      { status: "paid", createdAt: at(400) },
    ];
    expect((await run()).unpaidCheckouts).toBe(1);
    expect(checkouts).toHaveLength(2);
  });

  it("records a second gift from someone added by hand long ago", async () => {
    insert({ source: "manual", isRecurring: false, amount: 500, email: "a@example.test", createdAt: new Date((NOW_S - 300 * DAY) * 1000) });
    payments = [payment("again", { email: "a@example.test", notes: { platform: "forthepeople.in" } })];
    expect((await run()).payments).toMatchObject({ recorded: 1, review: 0 });
  });

  it("reads every page", async () => {
    payments = Array.from({ length: 150 }, (_, i) => payment(`p${i}`, { status: "failed" }));
    expect((await run()).payments.seen).toBe(150);
    expect(calls.filter((c) => c === "/v1/payments")).toHaveLength(2);
  });
});

describe("subscriptions", () => {
  it("adds a paid subscription that has no row, hidden, until current_end plus grace", async () => {
    subscriptions = [subscription()];
    expect((await run()).subscriptions.created).toBe(1);
    expect((await run()).subscriptions).toMatchObject({ created: 0, unchanged: 1 });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "Asha Rao", isPublic: false, subscriptionStatus: "active", expiresAt: END_WITH_GRACE });
  });

  it("adds nothing for another product's subscription or one never paid", async () => {
    subscriptions = [subscription({ notes: { name: "X Y" } }), subscription({ id: "sub_2", status: "authenticated", paid_count: 0 })];
    expect((await run()).subscriptions.skipped).toBe(2);
    expect(rows).toHaveLength(0);
  });

  it("updates an existing row: active extends, cancelled ends with the paid period", async () => {
    insert({ razorpaySubscriptionId: "sub_1", subscriptionStatus: "active", expiresAt: new Date((NOW_S - DAY) * 1000) });
    subscriptions = [subscription()];
    await run();
    expect(rows[0].expiresAt).toEqual(END_WITH_GRACE);
    subscriptions = [subscription({ status: "cancelled" })];
    await run();
    expect(rows[0]).toMatchObject({ subscriptionStatus: "cancelled", expiresAt: new Date(END * 1000) });
  });

  it("saves a paid subscription whose district does not exist without a place, for the owner to look at", async () => {
    subscriptions = [subscription({ notes: { ...(subscription().notes as Row), districtId: "gone" } })];
    expect((await run()).subscriptions).toMatchObject({ created: 0, review: 1 });
    expect(rows[0]).toMatchObject({ name: "Asha Rao", districtId: null, stateId: null });
  });

  it("writes nothing on a dry run", async () => {
    payments = [payment("pay_1", { notes: { platform: "forthepeople.in" } })];
    subscriptions = [subscription()];
    const report = await reconcilePayments({ days: 35, now: NOW, dryRun: true });
    expect([report.payments.recorded, report.subscriptions.created, rows.length]).toEqual([1, 1, 0]);
  });
});

describe("subscriptionState", () => {
  const old = new Date((NOW_S - 5 * DAY) * 1000);
  it("never extends while a debit is failing, and ignores unknown states", () => {
    expect(subscriptionState(subscription({ status: "pending" }), old, NOW)?.expiresAt).toEqual(old);
    expect(subscriptionState(subscription({ status: "authenticated" }), old, NOW)).toBeNull();
    expect(subscriptionState(subscription({ status: "halted" }), old, NOW)).toEqual({ subscriptionStatus: "expired", expiresAt: old });
    expect(subscriptionExpiry(null)).toBeNull();
  });

  it("counts only the months paid when Razorpay moves current_end on after failed debits", () => {
    const at = (iso: string) => Date.parse(iso) / 1000;
    const halted = { status: "halted", paid_count: 1, created_at: at("2026-04-15T00:00:00Z"), current_end: at("2027-01-14T00:00:00Z") };
    expect(subscriptionState(halted, null, NOW)).toEqual({ subscriptionStatus: "expired", expiresAt: new Date("2026-05-15T00:00:00Z") });
  });
});

describe("webhook and verify-subscription", () => {
  const charged = async () => {
    const body = JSON.stringify({
      event: "subscription.charged",
      payload: { subscription: { entity: subscription() }, payment: { entity: { id: "pay_s1" } } },
    });
    const signature = createHmac("sha256", "test_hook").update(body).digest("hex");
    return webhook(new Request("http://test", { method: "POST", body, headers: { "x-razorpay-signature": signature } }) as never);
  };
  const verify = async (paymentId: string) =>
    verifySubscription(
      new Request("http://test", {
        method: "POST",
        body: JSON.stringify({
          razorpay_subscription_id: "sub_1",
          razorpay_payment_id: paymentId,
          razorpay_signature: createHmac("sha256", "test_secret").update(`${paymentId}|sub_1`).digest("hex"),
          name: "Asha Rao",
          isPublic: true,
        }),
      }) as never,
    );

  it("charged creates the missing row from the notes, then follows current_end", async () => {
    expect((await charged()).status).toBe(200);
    expect((await charged()).status).toBe(200);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ paymentId: "pay_s1", expiresAt: END_WITH_GRACE, isPublic: false });
  });

  const captured = async (extra: Row, signedWith = "test_hook") => {
    const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: payment("pay_1", extra) } } });
    const signature = createHmac("sha256", signedWith).update(body).digest("hex");
    return (await webhook(new Request("http://test", { method: "POST", body, headers: { "x-razorpay-signature": signature } }) as never)).status;
  };

  it("records a gift from our checkout once, however often the event is sent", async () => {
    checkouts = [{ razorpayOrderId: "order_pay_1", name: "Asha Rao", isPublic: true, message: null, tier: "chai", email: null }];
    expect(await captured({}, "guess")).toBe(401);
    expect(rows).toHaveLength(0);
    for (let i = 0; i < 3; i++) expect(await captured({})).toBe(200);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "Asha Rao", amount: 500, isPublic: true });
  });

  it("leaves out payments made elsewhere, other currencies, refunds and mandates", async () => {
    const ours = { platform: "forthepeople.in" };
    for (const extra of [{}, { notes: ours, currency: "USD" }, { notes: ours, amount_refunded: 100 }, { notes: { ...ours, tier: "district" } }, { notes: ours, status: "failed" }]) {
      expect(await captured(extra)).toBe(200);
    }
    expect(rows).toHaveLength(0);
    expect(await captured({ notes: ours })).toBe(200);
    expect(rows).toHaveLength(1);
  });

  it("verify sets an expiry at creation", async () => {
    subscriptions = [subscription()];
    await verify("pay_v");
    expect(rows[0]).toMatchObject({ expiresAt: END_WITH_GRACE, isPublic: true });
  });

  it("a mandate without a paid month waits, unlisted, until the month is paid", async () => {
    subscriptions = [subscription({ status: "authenticated", paid_count: 0, current_end: null })];
    await verify("pay_v");
    expect(rows[0].status).toBe("pending");
    await run();
    expect(rows[0].status).toBe("pending");
    subscriptions = [subscription()];
    await run();
    expect(rows[0]).toMatchObject({ status: "success", expiresAt: END_WITH_GRACE });
  });

  it("the charged event also lists a waiting supporter", async () => {
    insert({ razorpaySubscriptionId: "sub_1", status: "pending", activatedAt: NOW });
    await charged();
    expect(rows[0].status).toBe("success");
  });

  it("a late verify updates the job's row instead of adding a second one", async () => {
    subscriptions = [subscription()];
    await run();
    await verify("pay_late");
    expect(rows).toHaveLength(1);
    expect(rows[0].isPublic).toBe(true);
  });
});
