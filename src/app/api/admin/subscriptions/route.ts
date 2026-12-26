/**
 * ForThePeople.in — Subscription list for the Costs tab
 * GET /api/admin/subscriptions ([id]/route.ts changes one)
 */

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";

/** The list, without the stored logins ([id]/reveal gives those, one at a time and logged). */
export async function GET() {
  if (!(await requireAdmin()).ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const subs = await prisma.subscription.findMany({
    omit: { loginUsername: true, loginPassword: true, loginNotes: true },
    orderBy: { category: "asc" },
  });
  const totalMonthly = subs
    .filter((s) => s.status === "active" && s.billingCycle === "monthly")
    .reduce((sum, s) => sum + s.costINR, 0);
  const totalYearly = subs
    .filter((s) => s.status === "active" && s.billingCycle === "yearly")
    .reduce((sum, s) => sum + s.costINR, 0);

  return NextResponse.json({ subscriptions: subs, totalMonthly, totalYearlyPerMonth: totalYearly / 12 });
}
