/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { NextRequest, NextResponse } from "next/server";
import { inBackground } from "@/lib/background";
import { prisma } from "@/lib/db";
import { alertNewFeedback } from "@/lib/admin-alerts";
import { isAutoClassifyEnabled } from "@/lib/admin-settings";
import { classifyFeedback } from "@/lib/feedback-classifier";
import { errorSummary } from "@/lib/error-summary";
import { rateLimit, hashIp, getClientIp } from "@/lib/rate-limit";
import { readBody, NOT_A_FORM } from "@/lib/read-body";
import { checkEmail } from "@/lib/validators/email";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const ipHash = hashIp(ip);
    const rl = await rateLimit(`feedback:${ipHash}`, 10, 3600);
    if (!rl.success) {
      return NextResponse.json(
        { error: "Rate limit — max 10 feedback submissions per hour." },
        { status: 429, headers: { "Retry-After": "3600" } },
      );
    }

    const body = await readBody(req);
    if (!body) return NextResponse.json({ error: NOT_A_FORM }, { status: 400 });
    const { type, module, subject, message, email, name, districtSlug, stateSlug, page, rating } = body;

    // Validate required fields
    if (!type || typeof type !== "string" || type.length > 40 || !subject || !message) {
      return NextResponse.json({ error: "type, subject, and message are required" }, { status: 400 });
    }
    // Length caps on free-text fields — reject grossly over-long input before storing.
    if (typeof subject !== "string" || subject.length > 200) {
      return NextResponse.json({ error: "Subject too long (max 200 chars)" }, { status: 400 });
    }
    if (typeof message !== "string" || message.length > 2000) {
      return NextResponse.json({ error: "Message too long (max 2000 chars)" }, { status: 400 });
    }

    // Checked before it is stored: the admin's reply is sent to it.
    const sender = checkEmail(email);
    if (!sender.ok) {
      return NextResponse.json({ error: sender.reason }, { status: 400 });
    }

    const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.slice(0, max) : null);

    // Look up district if provided
    let districtId: string | undefined;
    if (typeof districtSlug === "string" && typeof stateSlug === "string" && districtSlug && stateSlug) {
      const district = await prisma.district.findFirst({
        where: { slug: districtSlug, state: { slug: stateSlug } },
        select: { id: true },
      });
      districtId = district?.id;
    }

    const feedback = await prisma.feedback.create({
      data: {
        type,
        module: text(module, 60),
        subject: subject.slice(0, 200),
        message: message.slice(0, 2000),
        email: sender.email,
        name: text(name, 100),
        page: text(page, 500),
        rating: Number.isFinite(Number(rating)) && rating != null ? Math.min(5, Math.max(1, Math.round(Number(rating)))) : null,
        // The salted hash, never the raw address: repeat senders still group,
        // and nothing reads it back (docs/ARCHITECTURE.md §5).
        ipAddress: ip === "unknown" ? null : ipHash,
        userAgent: req.headers.get("user-agent")?.slice(0, 500) ?? null,
        districtId: districtId ?? null,
        status: "new",
      },
    });

    inBackground(alertNewFeedback(type, subject));

    // Auto-classify if enabled (background, don't block response)
    inBackground(
      isAutoClassifyEnabled().then((enabled) =>
        enabled ? classifyFeedback(feedback.id, type, subject, message, module, districtSlug) : undefined,
      ),
    );

    return NextResponse.json({ success: true, id: feedback.id });
  } catch (err) {
    console.error("[feedback POST]", errorSummary(err));
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
