/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// What the admin tools may send out, show or remove (Dec 2026 review).
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  feedback: { findUnique: vi.fn(), update: vi.fn() },
  supporter: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
  district: { findFirst: vi.fn() },
  leader: { findFirst: vi.fn(), update: vi.fn(), delete: vi.fn() },
  aIUsageLog: { findFirst: vi.fn() },
  factCheck: { findFirst: vi.fn() },
  localAlert: { count: vi.fn() },
  subscription: { findUnique: vi.fn() },
  $queryRaw: vi.fn(),
}));
const session = vi.hoisted(() => ({ ok: true }));
const sendEmail = vi.hoisted(() => vi.fn(async (mail: { subject: string; html: string }) => ({ success: Boolean(mail) })));
const audit = vi.hoisted(() => vi.fn());

vi.mock("@/lib/db", () => ({ default: db, prisma: db }));
vi.mock("@/lib/email", () => ({ sendEmail }));
vi.mock("@/lib/admin-auth", () => ({ requireAdmin: async () => session }));
const vault = vi.hoisted(() => ({ open: false }));
vi.mock("@/lib/vault-session", () => ({
  requireVaultSession: async () => (vault.open ? { ok: true, token: "t" } : { ok: false, res: Response.json({ error: "Vault locked" }, { status: 403 }) }),
}));
vi.mock("@/lib/audit-log", () => ({ logAuditAuto: audit }));
vi.mock("@/lib/update-log", () => ({ logUpdate: vi.fn() }));
vi.mock("@/lib/supporter-cache", () => ({ bustSupporterCaches: vi.fn() }));
vi.mock("@/lib/cache", () => ({ dropModuleCaches: async () => true }));
vi.mock("@/lib/cron-auth", () => ({
  cronIntervalMinutes: () => 60,
  getCronRun: async () => ({ status: "error", error: "connect ECONNREFUSED db.internal:5432", startedAt: new Date().toISOString() }),
}));
vi.mock("@/lib/ai-provider", () => ({
  getAIDegradedState: async () => ({ at: "2026-12-01", error: "401 from key sk-abc" }),
  getModelExpiryWarnings: async () => [],
  getModelForPurpose: () => "model",
}));

const post = (body: unknown) => new NextRequest("http://localhost/x", { method: "POST", body: JSON.stringify(body) });

beforeEach(() => {
  vi.clearAllMocks();
  session.ok = true;
});

describe("the reply to a feedback message", () => {
  it("carries our words as plain text, and nothing the visitor wrote", async () => {
    db.feedback.findUnique.mockResolvedValue({ email: "someone@example.com", subject: "Win a prize", message: "Go to evil.example" });
    const { replyToFeedback } = await import("@/lib/feedback-reply");
    await replyToFeedback("f1", 'Fixed <b>today</b>.\nThank you & "bye"', true);
    const mail = sendEmail.mock.calls[0][0];
    expect(mail.html).toContain("Fixed &lt;b&gt;today&lt;/b&gt;.<br/>Thank you &amp; &quot;bye&quot;");
    expect(mail.subject + mail.html).not.toMatch(/evil\.example|Win a prize/);
  });
});

describe("a flagged supporter name", () => {
  it("is hidden; the gift itself is never deleted", async () => {
    db.supporter.findUnique.mockResolvedValue({ id: "s1", name: "x", paymentId: "pay_1", tier: "custom" });
    const { PATCH } = await import("@/app/api/admin/supporters/[id]/flag/route");
    const ctx = { params: Promise.resolve({ id: "s1" }) };
    expect((await PATCH(post({ action: "hide" }), ctx)).status).toBe(200);
    expect(db.supporter.update).toHaveBeenCalledWith({ where: { id: "s1" }, data: { isPublic: false, nameFlagged: false } });
    expect(audit.mock.calls[0][0].details.paymentId).toBe("pay_1");
    expect((await PATCH(post({ action: "delete" }), ctx)).status).toBe(400);
    expect(db.supporter.delete).not.toHaveBeenCalled();
  });
});

describe("the content editor", () => {
  it("touches only rows of the district it was opened for", async () => {
    db.district.findFirst.mockResolvedValue({ id: "mandya", name: "Mandya" });
    db.leader.findFirst.mockImplementation(async ({ where }) => (where.districtId === "mandya" && where.id === "here" ? { id: "here", name: "A" } : null));
    const { POST } = await import("@/app/api/admin/content/save/route");
    const res = await POST(post({
      module: "leaders",
      districtSlug: "mandya",
      updates: [{ id: "here", changes: { name: "B" } }, { id: "elsewhere", changes: { name: "C" } }],
      deletes: ["elsewhere"],
    }));
    expect(await res.json()).toEqual({ updated: 1, created: 0, deleted: 0 });
    expect(db.leader.delete).not.toHaveBeenCalled();
  });
});

describe("a stored service login", () => {
  it("is shown only while the vault is unlocked, not to any signed-in session", async () => {
    db.subscription.findUnique.mockResolvedValue({ id: "s1", name: "Host", loginUsername: "owner", loginPassword: null });
    const { GET } = await import("@/app/api/admin/subscriptions/[id]/reveal/route");
    const reveal = () => GET(new NextRequest("http://localhost/x"), { params: Promise.resolve({ id: "s1" }) });
    vault.open = false;
    expect((await reveal()).status).toBe(403);
    expect(db.subscription.findUnique).not.toHaveBeenCalled();
    vault.open = true;
    expect(await (await reveal()).json()).toMatchObject({ username: "owner" });
    expect(audit).toHaveBeenCalledOnce();
  });
});

describe("/api/health", () => {
  const read = async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db.$queryRaw.mockRejectedValue(new Error("password authentication failed for db.internal"));
    const { GET } = await import("@/app/api/health/route");
    return JSON.stringify(await (await GET(new NextRequest("http://localhost/api/health"))).json());
  };
  it("shows error texts only to a signed-in admin", async () => {
    session.ok = false;
    const open = await read();
    expect(open).toContain('"status":"degraded"');
    expect(open).not.toMatch(/db\.internal|sk-abc|ECONNREFUSED/);
    session.ok = true;
    expect(await read()).toMatch(/ECONNREFUSED/);
  });
});
