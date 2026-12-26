/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Everything a stranger can write to (Dec 2026 security review): the Worker's
// gate in front of the site's own route handlers, and what those handlers
// refuse. The database, the counter and Razorpay are fakes.
import { readFileSync } from "node:fs";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { INDIA_STATES } from "@/lib/constants/districts";

const counters = new Map<string, number>();
const saved: { table: string; data: Record<string, unknown> }[] = [];
const create = (table: string) => async ({ data }: { data: Record<string, unknown> }) => {
  saved.push({ table, data });
  return { id: `${table}1`, ...data };
};
const db = {
  adminSetting: { findUnique: async () => null },
  feedback: { create: create("feedback") },
  suggestion: { create: create("suggestion") },
  contribution: { create: create("contribution"), update: async () => ({}) },
  district: { findFirst: async () => null, findUnique: async ({ where }: { where: { id: string } }) => (where.id === "d1" ? { stateId: "s1" } : null) },
  state: { findUnique: async ({ where }: { where: { id: string } }) => (where.id === "s1" ? { id: "s1" } : null) },
  featureRequest: { findUnique: async () => ({ id: "f1", votes: 4 }), update: async () => ({ votes: 5 }) },
  featureVote: { findUnique: async () => null, create: async () => ({}) },
  $transaction: async (): Promise<unknown> => Promise.reject(Object.assign(new Error("unique"), { code: "P2002" })),
  districtRequest: { upsert: async () => ({ requestCount: 7 }) },
  $disconnect: async () => {},
};
vi.mock("@/lib/db", () => ({ prisma: db, default: db }));
const ends = new Map<string, number>();
const store = {
  set: async (key: string, value: number, o: { nx?: boolean; ex?: number }) => {
    if (o.nx && counters.has(key)) return null;
    counters.set(key, value);
    ends.set(key, o.ex!);
    return "OK";
  },
  incr: async (key: string) => (counters.set(key, (counters.get(key) ?? 0) + 1), counters.get(key)!),
  del: async () => 0,
  scan: async () => ["0", []],
};
vi.mock("@/lib/redis", () => ({ redis: store, default: store }));
vi.mock("@/lib/background", () => ({ inBackground: () => {} }));
vi.mock("@/lib/admin-alerts", () => ({ alertNewFeedback: async () => {}, alertPaymentReceived: async () => {} }));
vi.mock("@/lib/feedback-classifier", () => ({ classifyFeedback: async () => {} }));
const razorpay: { url: string; body: { notes?: Record<string, string> } }[] = [];
vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
  razorpay.push({ url, body: JSON.parse(String(init.body)) });
  return Response.json({ id: "rzp_1", amount: 1, currency: "INR", short_url: "x" });
});

const ENV = { DATABASE_URL: "x", STATE_STORE: "postgres", VOTE_IP_SALT: "test-salt", RAZORPAY_KEY_ID: "test_key", RAZORPAY_KEY_SECRET: "test_secret", ADMIN_EMAIL: "", RAZORPAY_WEBHOOK_SECRET: "test_hook" };
for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
afterAll(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
beforeEach(() => {
  counters.clear();
  ends.clear();
  saved.length = 0;
  razorpay.length = 0;
});

const { api, ROUTES } = await import("../scripts/static-site/lib/api");
const { hashIp, visitorAddress } = await import("@/lib/rate-limit");
const { errorSummary } = await import("@/lib/error-summary");

const seen: string[] = [];
const open = { WRITE_LIMIT: { limit: async ({ key }: { key: string }) => (seen.push(key), { success: true }) } };
const post = (path: string, body: unknown, { ip = "203.0.113.7", env = open as object, headers = {} } = {}) =>
  api(
    new Request(`https://forthepeople.in${path}`, {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
      headers: { "cf-connecting-ip": ip, ...headers },
    }),
    env,
    { waitUntil: () => {} },
  ) as Promise<Response>;
const feedback = { type: "bug", subject: "A page", message: "Something is wrong here" };

describe("the Worker's settings", () => {
  const config = readFileSync("scripts/static-site/wrangler.jsonc", "utf8");
  it("turns the hourly limits on and answers only at the site's own address", () => {
    expect(config).toMatch(/^\s*"vars": \{ "STATE_STORE": "postgres" \}/m);
    expect(config).toMatch(/^\s*"ratelimits": .*"name": "WRITE_LIMIT"/m);
    expect(config).toMatch(/^\s*"workers_dev": false/m);
  });
  it("needs the counter store and the address key for every visitor route", () => {
    for (const [path, route] of Object.entries(ROUTES)) {
      if (!route.server) expect(route.needs, path).toEqual(expect.arrayContaining(["STATE_STORE", "VOTE_IP_SALT"]));
    }
  });
});

describe("the gate in front of every form", () => {
  it("refuses writes when a limiter is missing", async () => {
    expect((await post("/api/feedback", feedback, { env: {} })).status).toBe(503);
    vi.stubEnv("STATE_STORE", "");
    expect((await post("/api/feedback", feedback)).status).toBe(503);
    vi.stubEnv("STATE_STORE", ENV.STATE_STORE);
    expect(saved).toHaveLength(0);
  });
  it("refuses a body over 10 KB, by its header or by its bytes, but takes the longest honest form", async () => {
    expect((await post("/api/feedback", "x".repeat(10_001))).status).toBe(413);
    expect((await post("/api/feedback", "{}", { headers: { "content-length": "90000" } })).status).toBe(413);
    expect((await post("/api/feedback", { ...feedback, message: "ಕ".repeat(2000) })).status).toBe(200);
  });
  it("stops reading an endless body that does not say how long it is", async () => {
    let sent = 0;
    const endless = new ReadableStream<Uint8Array>({ pull: (c) => (sent++, c.enqueue(new Uint8Array(4_000))) });
    const request = new Request("https://forthepeople.in/api/feedback", { method: "POST", body: endless, duplex: "half" } as RequestInit);
    expect((await api(request, open, { waitUntil: () => {} }))!.status).toBe(413);
    expect(sent).toBeLessThan(10);
  });
  it("counts an IPv6 visitor by the /64, at the minute limit and the hourly one", async () => {
    seen.length = 0;
    for (let i = 1; i <= 11; i++) {
      const res = await post("/api/feedback", feedback, { ip: `2001:db8:1:2::${i.toString(16)}` });
      expect(res.status).toBe(i <= 10 ? 200 : 429);
    }
    expect(new Set(seen).size).toBe(1);
  });
});

describe("a counter", () => {
  it("has its end before its first count, so a failed call cannot shut a visitor out for good", async () => {
    const real = store.incr;
    store.incr = async () => {
      throw new Error("connection lost");
    };
    await post("/api/suggestions", {});
    store.incr = real;
    expect([...ends.values()]).toEqual([3600]);
    await post("/api/suggestions", {});
    expect([...counters.values()]).toEqual([1]);
    expect(ends.size).toBe(1);
  });
});

describe("visitorAddress and hashIp", () => {
  it("cuts IPv6 to its /64 however it is written, and keeps IPv4 whole", () => {
    expect(visitorAddress("2001:db8:1:2:a:b:c:d")).toBe("2001:db8:1:2::/64");
    expect(visitorAddress("2001:0DB8:0001:0002::1")).toBe("2001:db8:1:2::/64");
    expect(visitorAddress("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(visitorAddress("::1")).toBe("0:0:0:0::/64");
    expect(visitorAddress("::ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(visitorAddress("203.0.113.7")).toBe("203.0.113.7");
    expect(visitorAddress("unknown")).toBe("unknown");
  });
  it("is keyed: another key gives another code", () => {
    const code = hashIp("203.0.113.7");
    expect(code).toMatch(/^[0-9a-f]{32}$/);
    vi.stubEnv("VOTE_IP_SALT", "other");
    expect(hashIp("203.0.113.7")).not.toBe(code);
    vi.stubEnv("VOTE_IP_SALT", ENV.VOTE_IP_SALT);
    expect(hashIp("203.0.113.7", "Firefox")).not.toBe(code);
  });
});

describe("what the forms refuse", () => {
  const order = { amount: 500, tier: "custom", name: "Asha Rao", isPublic: true };
  const monthly = { amount: 99, tier: "district", name: "Asha Rao", phone: "9876543210", districtId: "d1", stateId: "s9" };

  it("an e-mail that is not one, everywhere before it is stored or passed on", async () => {
    const bad = ["not an address", "a@b", { toString: "x" }, `${"a".repeat(250)}@b.in`, "a@b.in\nBcc: c@d.in", "<b>@x.in"];
    for (const email of bad) {
      expect((await post("/api/feedback", { ...feedback, email }, { ip: "a" })).status).toBe(400);
      expect((await post("/api/payment/create-order", { ...order, email }, { ip: "b" })).status).toBe(400);
      counters.clear();
      expect((await post("/api/payment/create-subscription", { ...monthly, email })).status).toBe(400);
      expect((await post("/api/suggestions", { name: "Asha Rao", title: "A title", body: "x".repeat(30), email })).status).toBe(400);
      counters.clear();
    }
    expect(saved).toHaveLength(0);
    expect(razorpay).toHaveLength(0);
    expect((await post("/api/payment/create-order", { ...order, email: " a@b.in " })).status).toBe(200);
    expect(saved[0].data.email).toBe("a@b.in");
  });

  it("a place that does not exist, for every monthly plan, and takes the state from the district", async () => {
    expect((await post("/api/payment/create-subscription", { ...monthly, districtId: "gone" })).status).toBe(400);
    expect((await post("/api/payment/create-subscription", { ...monthly, tier: "patron", amount: 9999, districtId: null, stateId: "gone" })).status).toBe(400);
    expect(razorpay).toHaveLength(0);
    expect((await post("/api/payment/create-subscription", monthly)).status).toBe(200);
    expect(razorpay[1].body.notes).toMatchObject({ districtId: "d1", stateId: "s1" });
  });

  it("more than ten votes a month for one district from one address", async () => {
    const state = INDIA_STATES.find((s) => s.districts.some((d) => !d.active))!;
    const place = { stateName: state.name, districtName: state.districts.find((d) => !d.active)!.name };
    const vote = (ip?: string) => post("/api/district-request", place, { ip });
    for (let i = 1; i <= 10; i++) expect((await vote()).status).toBe(200);
    expect((await vote()).status).toBe(429);
    expect((await vote("198.51.100.4")).status).toBe(200);
  });
});

describe("a body that is not a form", () => {
  it("is refused with 400 by every visitor route, and nothing is saved", async () => {
    for (const [path, route] of Object.entries(ROUTES)) {
      if (route.server || path === "/api/features") continue; // a vote has no body
      for (const body of ["not json", "null", "[]", "5", ""]) {
        expect((await post(path, body)).status, `${path} ${body}`).toBe(400);
        counters.clear();
      }
    }
    expect(saved).toHaveLength(0);
    expect(razorpay).toHaveLength(0);
  });
  it("loses the characters the database refuses, and a title stays on one line", async () => {
    expect((await post("/api/feedback", { ...feedback, subject: "a\0b" })).status).toBe(200);
    expect((await post("/api/suggestions", { name: "Asha Rao", title: "First\r\nBcc: x", body: "x".repeat(30) })).status).toBe(200);
    expect(saved.map((r) => r.data.subject ?? r.data.title)).toEqual(["ab", "First Bcc: x"]);
  });
  it("two votes at the same moment: the second is told it already voted", async () => {
    expect((await post("/api/features?id=f1", "")).status).toBe(409);
    expect((await post("/api/features?id=%00", "")).status).toBe(400);
  });
});

describe("errorSummary", () => {
  it("names the kind of error and never its text", () => {
    const err = Object.assign(new Error("Invalid value for email: asha@example.test"), { name: "PrismaClientKnownRequestError", code: "P2002" });
    expect(errorSummary(err)).toBe("PrismaClientKnownRequestError P2002");
    expect(errorSummary({ statusCode: 400, error: { code: "BAD_REQUEST_ERROR", description: "9876543210 is not valid" } })).toBe("Error BAD_REQUEST_ERROR 400");
    expect(errorSummary("text")).toBe("string");
  });
});
