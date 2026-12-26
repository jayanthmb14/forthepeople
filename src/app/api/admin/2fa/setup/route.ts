/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { generateTOTPSecret, generateQRCode, generateBackupCodes } from "@/lib/totp";
import { canStartTotpSetup } from "@/lib/admin-second-factor";

// POST: Generate new TOTP secret + QR code (does NOT enable 2FA yet)
// Stores the pending secret in DB under a temp field until verify confirms it.
// Only while 2FA is off: the secret and backup codes live in the same
// columns, so a setup started while 2FA is on (and never finished) would
// silently break the owner's authenticator app and backup codes.
export async function POST() {
  if (!(await requireAdmin()).ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const current = await prisma.adminAuth.findUnique({ where: { id: "admin" }, select: { totpEnabled: true } });
  const gate = canStartTotpSetup(Boolean(current?.totpEnabled));
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const { secret, encryptedSecret } = generateTOTPSecret();
  const qrCodeDataUrl = await generateQRCode(secret);
  const { codes, encryptedCodes } = generateBackupCodes();

  // Store pending secret in DB (totpEnabled stays false until verify)
  await prisma.adminAuth.upsert({
    where: { id: "admin" },
    update: { totpSecret: encryptedSecret, backupCodes: encryptedCodes },
    create: {
      id: "admin",
      totpSecret: encryptedSecret,
      backupCodes: encryptedCodes,
      totpEnabled: false,
    },
  });

  return NextResponse.json(
    {
      qrCodeDataUrl,
      secret, // plain text for manual entry
      backupCodes: codes,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
