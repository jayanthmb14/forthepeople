/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Stored API keys, service passwords and the 2FA secret (src/lib/encryption.ts):
// a changed value must fail, the admin password must never encrypt anything,
// and values written before Dec 2026 must stay readable.
import { createCipheriv, randomBytes, scryptSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { decrypt, encrypt, isEncrypted, isOldFormat } from "@/lib/encryption";

const oldKeys = new Map(["test-encryption-secret", "test-admin-password", "a third secret"].map((s) => [s, scryptSync(s, "forthepeople-salt-v2", 32)]));

/** What encrypt() wrote until Dec 2026. */
function oldEncrypt(text: string, secret: string): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-256-cbc", oldKeys.get(secret)!, iv);
  return `${iv.toString("hex")}:${cipher.update(text, "utf8", "hex")}${cipher.final("hex")}`;
}

beforeEach(() => {
  vi.stubEnv("ENCRYPTION_SECRET", "test-encryption-secret");
  vi.stubEnv("ADMIN_PASSWORD", "test-admin-password");
});
afterEach(() => vi.unstubAllEnvs());

describe("encrypt / decrypt", () => {
  it("gives the text back, in any script, and never the same bytes twice", () => {
    for (const text of ["sk-or-v1-abc", "ಪಾಸ್‌ವರ್ಡ್", ""]) expect(decrypt(encrypt(text))).toBe(text);
    expect(encrypt("a")).not.toBe(encrypt("a"));
  });

  it("refuses a value somebody changed", () => {
    const [v, iv, tag, data] = encrypt("secret").split(":");
    const flipped = (parseInt(data[0], 16) ^ 1).toString(16) + data.slice(1);
    expect(() => decrypt([v, iv, tag, flipped].join(":"))).toThrow();
    expect(() => decrypt([v, iv, tag.slice(0, 8), data].join(":"))).toThrow();
    expect(() => decrypt("plain text")).toThrow();
  });

  it("does not encrypt with the admin password when ENCRYPTION_SECRET is missing", () => {
    vi.stubEnv("ENCRYPTION_SECRET", "");
    expect(() => encrypt("secret")).toThrow(/ENCRYPTION_SECRET/);
  });

  it("still reads old values, whichever of the two keys wrote them", () => {
    expect(decrypt(oldEncrypt("one", "test-encryption-secret"))).toBe("one");
    // Many rounds: a wrong key gets past the padding check now and then.
    for (let i = 0; i < 300; i++) expect(decrypt(oldEncrypt(`two ${i}`, "test-admin-password"))).toBe(`two ${i}`);
    expect(() => decrypt(oldEncrypt("three", "a third secret"))).toThrow();
  });

  it("tells old, new and plain values apart (the rewrite script)", () => {
    const old = oldEncrypt("x", "a third secret");
    expect([isEncrypted(old), isOldFormat(old)]).toEqual([true, true]);
    expect([isEncrypted(encrypt("x")), isOldFormat(encrypt("x"))]).toEqual([true, false]);
    expect(isEncrypted("hunter2:abc")).toBe(false);
  });
});
