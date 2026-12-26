/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The second login step (Dec 2026 review): a failed database read, a missing
// secret, a code used twice or a password in a request header must never let
// anyone in.
import { readFileSync } from "node:fs";
import path from "node:path";
import * as OTPAuth from "otpauth";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { canStartTotpSetup, secondStep } from "@/lib/admin-second-factor";

const store = vi.hoisted(() => ({ keys: new Set<string>(), down: false }));
const request = vi.hoisted(() => ({ headers: new Map<string, string>(), auth: null as unknown, cookies: new Map<string, string>() }));
const adminAuth = vi.hoisted(() => ({ findUnique: vi.fn(), updateMany: vi.fn(), upsert: vi.fn() }));

vi.hoisted(() => {
  process.env.ADMIN_SESSION_SECRET = "test-session-secret";
  process.env.ADMIN_PASSWORD = "test-admin-password";
  process.env.ENCRYPTION_SECRET = "test-encryption-secret";
});
vi.mock("@/lib/redis", () => {
  const redis = {
    set: async (key: string, _v: unknown, o?: { nx?: boolean }) => {
      if (store.down) throw new Error("down");
      if (o?.nx && store.keys.has(key)) return null;
      store.keys.add(key);
      return "OK";
    },
    get: async () => null,
    exists: async (key: string) => (store.keys.has(key) ? 1 : 0),
    incr: async () => 1,
    expire: async () => 1,
    del: async (...keys: string[]) => keys.filter((k) => store.keys.delete(k)).length,
  };
  return { default: redis, redis };
});
vi.mock("@/lib/db", () => {
  const prisma = { adminAuth };
  return { default: prisma, prisma };
});
vi.mock("next/headers", () => ({
  headers: async () => ({ get: (k: string) => request.headers.get(k) ?? null }),
  cookies: async () => ({
    get: (k: string) => (request.cookies.has(k) ? { value: request.cookies.get(k) } : undefined),
    set: (k: string, v: string) => request.cookies.set(k, v),
    delete: (k: string) => request.cookies.delete(k),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { ADMIN_COOKIE, acceptTotpCode, requireAdmin } = await import("@/lib/admin-auth");
const { generateTOTPSecret } = await import("@/lib/totp");
const { loginAction } = await import("@/app/[locale]/admin/actions");

beforeEach(() => {
  store.keys.clear();
  store.down = false;
  request.headers.clear();
  request.cookies.clear();
  adminAuth.findUnique.mockReset();
  adminAuth.upsert.mockResolvedValue({});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const login = (password = "test-admin-password", locale = "en") => {
  const form = new FormData();
  form.set("locale", locale);
  form.set("password", password);
  return loginAction(form).then(
    () => "",
    (e: Error) => e.message,
  );
};

describe("the password step", () => {
  it("stops when the 2FA state cannot be read, instead of taking it for off", async () => {
    adminAuth.findUnique.mockRejectedValue(new Error("connection lost"));
    expect(await login()).toBe("redirect /en/admin?error=config");
    expect(request.cookies.has(ADMIN_COOKIE)).toBe(false);
  });
  it("stops when 2FA is on but its secret is gone", async () => {
    adminAuth.findUnique.mockResolvedValue({ totpEnabled: true, totpSecret: null });
    expect(await login()).toBe("redirect /en/admin?error=config");
    expect(request.cookies.has(ADMIN_COOKIE)).toBe(false);
  });
  it("asks for the code while 2FA is on, and signs in without one only when it is off", async () => {
    adminAuth.findUnique.mockResolvedValue({ totpEnabled: true, totpSecret: "x" });
    expect(await login()).toBe("redirect /en/admin?step=totp");
    expect(request.cookies.has(ADMIN_COOKIE)).toBe(false);

    adminAuth.findUnique.mockResolvedValue({ totpEnabled: false, totpSecret: null });
    expect(await login()).toBe("redirect /en/admin");
    expect((await requireAdmin()).ok).toBe(true);
  });
  it("never leads off the site, whatever language the form names", async () => {
    adminAuth.findUnique.mockResolvedValue({ totpEnabled: false, totpSecret: null });
    expect(await login("wrong", "/evil.example")).toBe("redirect /en/admin?error=1");
    expect(await login("test-admin-password", "kn")).toBe("redirect /kn/admin");
  });
  it("knows the three states", () => {
    expect(secondStep(null)).toBe("none");
    expect(secondStep({ totpEnabled: false, totpSecret: "from an unfinished setup" })).toBe("none");
    expect(secondStep({ totpEnabled: true, totpSecret: "x" })).toBe("code");
    expect(secondStep({ totpEnabled: true, totpSecret: null })).toBe("broken");
  });
});

describe("the 6-digit code", () => {
  const { secret, encryptedSecret } = generateTOTPSecret();
  const code = () => new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret), period: 30, digits: 6 }).generate();

  it("works once", async () => {
    const now = code();
    expect(await acceptTotpCode(encryptedSecret, now)).toBe(true);
    expect(await acceptTotpCode(encryptedSecret, now)).toBe(false);
  });
  it("is refused when nothing can say whether it was used", async () => {
    store.down = true;
    expect(await acceptTotpCode(encryptedSecret, code())).toBe(false);
  });
  it("is refused when wrong", async () => {
    const wrong = String((Number(code()) + 1) % 1_000_000).padStart(6, "0");
    expect(await acceptTotpCode(encryptedSecret, wrong)).toBe(false);
  });
});

describe("requireAdmin", () => {
  it("does not take the password from a request header", async () => {
    request.headers.set("x-admin-secret", "test-admin-password");
    request.headers.set("x-admin-password", "test-admin-password");
    expect((await requireAdmin()).ok).toBe(false);
  });
});

describe("setup and turning off", () => {
  it("never re-keys 2FA that is on (the owner's app and backup codes would stop working)", () => {
    expect(canStartTotpSetup(true)).toMatchObject({ ok: false, status: 409 });
    expect(canStartTotpSetup(false)).toEqual({ ok: true });
  });
  it("turning it off uses a code up, writes an audit row and ends every session", () => {
    const src = readFileSync(path.resolve(__dirname, "../src/app/api/admin/2fa/disable/route.ts"), "utf8");
    for (const call of ["acceptTotpCode(", "recordAdminAuthFailure(", "logAuditAuto(", "revokeAllAdminSessions("]) expect(src).toContain(call);
  });
});
