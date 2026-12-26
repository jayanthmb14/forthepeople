/**
 * One-shot admin endpoint that seeds the Karnataka tenders dataset. Safe to
 * run again (every entry is upserted). Needs a signed-in admin browser session.
 */

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { errorSummary } from "@/lib/error-summary";

// The seed touches about 80 rows across 5 tables.
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST() {
  if (!(await requireAdmin()).ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Dynamic import so the seed module isn't loaded unless this route fires.
    const mod = await import("@/../prisma/seed-tenders-karnataka");
    await mod.seedTendersKarnataka();
    return NextResponse.json({
      success: true,
      message:
        "Tenders seed complete. Check Prisma Studio or /api/tenders/<district>?status=LIVE to verify.",
    });
  } catch (err) {
    console.error("[seed-tenders]", errorSummary(err));
    return NextResponse.json({ success: false, error: "The seed failed. See the server log." }, { status: 500 });
  }
}
