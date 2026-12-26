/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Encryption of what the admin panel stores: API keys, service passwords, the
// 2FA secret and its backup codes.
//
//   v2:<iv>:<tag>:<data>   AES-256-GCM, key from ENCRYPTION_SECRET. A changed
//                          value fails to open instead of opening as rubbish.
//   <iv>:<data>            AES-256-CBC, written until Dec 2026. Still readable,
//                          never written. When ENCRYPTION_SECRET was missing
//                          those used ADMIN_PASSWORD, so that key is tried too.
//
// scripts/re-encrypt-secrets.ts rewrites the old ones.

import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

// scrypt is slow on purpose, so each key is worked out once per process.
const keys = new Map<string, Buffer>();
function key(secret: string, version: "v2" | "v2-gcm"): Buffer {
  const id = `${version}:${secret}`;
  const known = keys.get(id) ?? scryptSync(secret, `forthepeople-salt-${version}`, 32);
  keys.set(id, known);
  return known;
}

export function encrypt(text: string): string {
  const secret = process.env.ENCRYPTION_SECRET;
  if (!secret) throw new Error("ENCRYPTION_SECRET is not set: refusing to store a secret without it.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(secret, "v2-gcm"), iv);
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return ["v2", iv.toString("hex"), cipher.getAuthTag().toString("hex"), data.toString("hex")].join(":");
}

/** True for a value encrypt() wrote, now or before Dec 2026. */
export function isEncrypted(value: string): boolean {
  return value.startsWith("v2:") || isOldFormat(value);
}

/** True for a value that scripts/re-encrypt-secrets.ts should rewrite. */
export function isOldFormat(value: string): boolean {
  return /^[0-9a-f]{32}:(?:[0-9a-f]{32})+$/.test(value);
}

export function decrypt(value: string): string {
  if (value.startsWith("v2:")) {
    const secret = process.env.ENCRYPTION_SECRET;
    if (!secret) throw new Error("ENCRYPTION_SECRET is not set.");
    const [, iv, tag, data] = value.split(":");
    if (!iv || tag?.length !== 32 || data === undefined) throw new Error("Invalid encrypted format");
    const decipher = createDecipheriv("aes-256-gcm", key(secret, "v2-gcm"), Buffer.from(iv, "hex"));
    decipher.setAuthTag(Buffer.from(tag, "hex"));
    return Buffer.concat([decipher.update(Buffer.from(data, "hex")), decipher.final()]).toString("utf8");
  }

  if (!isOldFormat(value)) throw new Error("Invalid encrypted format");
  const [iv, data] = value.split(":");
  for (const secret of [process.env.ENCRYPTION_SECRET, process.env.ADMIN_PASSWORD]) {
    if (!secret) continue;
    try {
      const decipher = createDecipheriv("aes-256-cbc", key(secret, "v2"), Buffer.from(iv, "hex"));
      const plain = Buffer.concat([decipher.update(Buffer.from(data, "hex")), decipher.final()]);
      // A wrong key gets past the padding check once in 256 times; what comes
      // out is then almost never valid text.
      return new TextDecoder("utf-8", { fatal: true }).decode(plain);
    } catch {
      // try the next key
    }
  }
  throw new Error("Could not decrypt: neither ENCRYPTION_SECRET nor ADMIN_PASSWORD fits.");
}
