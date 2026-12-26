/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Rewrites every stored secret (API keys, service passwords, the 2FA secret and
 * its backup codes) in the current format of src/lib/encryption.ts. Values that
 * were stored without encryption get encrypted. Run it once with the old
 * ADMIN_PASSWORD and the ENCRYPTION_SECRET set; after that the password can
 * change without losing anything. Prints counts only, never a value.
 *
 *   npx tsx scripts/re-encrypt-secrets.ts            # count what would change
 *   npx tsx scripts/re-encrypt-secrets.ts --confirm  # rewrite
 */
import "./_env";
import { PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import { decrypt, encrypt, isEncrypted, isOldFormat } from "../src/lib/encryption";

const CONFIRM = process.argv.includes("--confirm");

/** The new value, or null when nothing has to change. Throws when no key fits. */
function rewritten(value: string | null): string | null {
  if (!value || (isEncrypted(value) && !isOldFormat(value))) return null;
  return encrypt(isEncrypted(value) ? decrypt(value) : value);
}

async function main() {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  const [keys, subscriptions, admin] = await Promise.all([
    prisma.adminAPIKey.findMany({ select: { id: true, encryptedKey: true } }),
    prisma.subscription.findMany({ select: { id: true, loginPassword: true } }),
    prisma.adminAuth.findUnique({ where: { id: "admin" }, select: { totpSecret: true, backupCodes: true } }),
  ]);

  const writes = [];
  for (const { id, encryptedKey } of keys) {
    const next = rewritten(encryptedKey);
    if (next) writes.push(prisma.adminAPIKey.update({ where: { id }, data: { encryptedKey: next } }));
  }
  for (const { id, loginPassword } of subscriptions) {
    const next = rewritten(loginPassword);
    if (next) writes.push(prisma.subscription.update({ where: { id }, data: { loginPassword: next } }));
  }
  const totpSecret = rewritten(admin?.totpSecret ?? null);
  const backupCodes = rewritten(admin?.backupCodes ?? null);
  if (totpSecret || backupCodes) {
    writes.push(prisma.adminAuth.update({
      where: { id: "admin" },
      data: { ...(totpSecret && { totpSecret }), ...(backupCodes && { backupCodes }) },
    }));
  }

  if (CONFIRM) await prisma.$transaction(writes);
  console.log(`${writes.length} rows ${CONFIRM ? "rewritten" : "to rewrite (add --confirm)"}, ${keys.length + subscriptions.length + (admin ? 1 : 0)} read`);
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("Nothing was changed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
