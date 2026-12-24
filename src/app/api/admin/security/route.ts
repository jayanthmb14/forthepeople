/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { decrypt } from "@/lib/encryption";
import { requireAdmin } from "@/lib/admin-auth";

// GET — return auth info (no secrets)
export async function GET() {
  if (!(await requireAdmin()).ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const auth = await prisma.adminAuth.findUnique({ where: { id: "admin" } });

  // Count remaining backup codes
  let backupCodeCount = 0;
  if (auth?.backupCodes) {
    try {
      const codes: string[] = JSON.parse(decrypt(auth.backupCodes));
      backupCodeCount = codes.length;
    } catch { /* ignore */ }
  }

  return NextResponse.json({
    totpEnabled: auth?.totpEnabled ?? false,
    totpVerifiedAt: auth?.totpVerifiedAt?.toISOString() ?? null,
    lastLoginAt: auth?.lastLoginAt?.toISOString() ?? null,
    lastLoginIp: auth?.lastLoginIp ?? null,
    backupCodeCount,
  });
}
