/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * For a lost phone AND lost backup codes: turns admin 2FA off, ends every admin
 * session and writes an audit row. Whoever can run this already holds the
 * database address, so it opens no new door. Set 2FA up again right after.
 *
 *   npx tsx scripts/turn-off-admin-2fa.ts            # show the current state
 *   npx tsx scripts/turn-off-admin-2fa.ts --confirm  # turn it off
 */
import "./_env";
import { PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";

async function main() {
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  const admin = await prisma.adminAuth.findUnique({ where: { id: "admin" }, select: { totpEnabled: true } });
  console.log(`Admin 2FA is ${admin?.totpEnabled ? "on" : "off"}.`);
  if (admin && process.argv.includes("--confirm")) {
    await prisma.$transaction([
      prisma.adminAuth.update({
        where: { id: "admin" },
        data: { totpEnabled: false, totpSecret: null, backupCodes: null, totpVerifiedAt: null },
      }),
      // Sessions, when STATE_STORE=postgres keeps them here (src/lib/pg-store.ts).
      prisma.adminSetting.deleteMany({ where: { key: { startsWith: "kv:admin:" } } }),
      prisma.adminAuditLog.create({ data: { actorLabel: "script", action: "2fa_disabled", resource: "AdminAuth" } }),
    ]);
    console.log("Turned off. Sign in with the password and set 2FA up again.");
  }
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
