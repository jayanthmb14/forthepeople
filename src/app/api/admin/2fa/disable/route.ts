/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { acceptTotpCode, recordAdminAuthFailure, requireAdmin, revokeAllAdminSessions } from "@/lib/admin-auth";
import { logAuditAuto } from "@/lib/audit-log";
import { getClientIp, hashIp, rateLimit } from "@/lib/rate-limit";

// POST: { code: "123456" } — a signed-in browser AND a fresh code. Afterwards
// every session ends, so a session somebody else holds does not outlive 2FA.
export async function POST(req: NextRequest) {
  if (!(await requireAdmin()).ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // The code check is a credential check, so throttle it (fail closed).
  const rl = await rateLimit(`admin-2fa-disable:${hashIp(getClientIp(req))}`, 5, 15 * 60, {
    failClosed: true,
  });
  if (!rl.success) {
    return NextResponse.json(
      { error: "Too many attempts. Try again in 15 minutes." },
      { status: 429, headers: { "Retry-After": "900" } }
    );
  }

  const body = await req.json().catch(() => ({}));
  const code = typeof body.code === "string" ? body.code.replace(/\s+/g, "") : "";
  if (!code) return NextResponse.json({ error: "code required" }, { status: 400 });

  const adminAuth = await prisma.adminAuth.findUnique({ where: { id: "admin" } });
  if (!adminAuth?.totpEnabled || !adminAuth?.totpSecret) {
    return NextResponse.json({ error: "2FA is not enabled" }, { status: 400 });
  }

  if (!(await acceptTotpCode(adminAuth.totpSecret, code))) {
    await recordAdminAuthFailure();
    return NextResponse.json({ error: "Wrong or already used code. Wait for the next one." }, { status: 400 });
  }

  await prisma.adminAuth.update({
    where: { id: "admin" },
    data: { totpEnabled: false, totpSecret: null, backupCodes: null, totpVerifiedAt: null },
  });

  await logAuditAuto({ action: "2fa_disabled", resource: "AdminAuth" });
  await revokeAllAdminSessions();

  return NextResponse.json({ disabled: true });
}
