/**
 * Public community suggestions endpoint.
 *
 *   POST /api/suggestions   submit (validated, rate-limited)
 *   GET  /api/suggestions   list ACCEPTED + IMPLEMENTED suggestions (public)
 *
 * Rate limit: 3 submissions per visitor per hour (src/lib/rate-limit.ts).
 *
 * With RESEND_API_KEY and ADMIN_EMAIL set, the owner gets an e-mail about each
 * one; sending it never delays or fails the answer.
 */

import { NextRequest, NextResponse } from "next/server";
import { inBackground } from "@/lib/background";
import { prisma } from "@/lib/db";
import { validateContributorName } from "@/lib/validators/contributor-name";
import { readBody, NOT_A_FORM } from "@/lib/read-body";
import { checkEmail } from "@/lib/validators/email";
import { sendEmail } from "@/lib/email";
import { escapeHtml as esc } from "@/lib/escape-html";
import { rateLimit, hashIp, getClientIp } from "@/lib/rate-limit";

const VALID_CATEGORIES = ["Feature", "Bug", "Data", "UX", "Other"] as const;

export async function POST(req: NextRequest) {
  const rl = await rateLimit(`suggestion:${hashIp(getClientIp(req))}`, 3, 3600);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Rate limit — max 3 suggestions per hour." },
      { status: 429, headers: { "Retry-After": "3600" } },
    );
  }

  const body = await readBody(req);
  if (!body) return NextResponse.json({ error: NOT_A_FORM }, { status: 400 });

  const nameResult = validateContributorName(body.name);
  if (!nameResult.ok) {
    return NextResponse.json({ error: nameResult.reason }, { status: 400 });
  }

  if (
    !body.title ||
    typeof body.title !== "string" ||
    body.title.trim().length < 5 ||
    body.title.trim().length > 120
  ) {
    return NextResponse.json({ error: "Title must be 5-120 characters." }, { status: 400 });
  }
  if (
    !body.body ||
    typeof body.body !== "string" ||
    body.body.trim().length < 20 ||
    body.body.trim().length > 2000
  ) {
    return NextResponse.json({ error: "Details must be 20-2000 characters." }, { status: 400 });
  }

  const category = VALID_CATEGORIES.includes(body.category) ? body.category : "Other";
  const sender = checkEmail(body.email);
  if (!sender.ok) {
    return NextResponse.json({ error: sender.reason }, { status: 400 });
  }

  const title = body.title.trim().replace(/\s+/g, " "); // one line: it is also the subject of an e-mail
  const suggestion = await prisma.suggestion.create({
    data: {
      name: nameResult.cleaned,
      email: sender.email,
      title,
      body: body.body.trim(),
      category,
      status: "PENDING",
    },
  });

  // Fire-and-forget email notification (never block submission on failure).
  const owner = process.env.ADMIN_EMAIL;
  if (owner) inBackground(sendEmail({
    to: owner,
    subject: `[FTP Suggestion] ${suggestion.title.slice(0, 60)}`,
    html: `<p>From: <strong>${esc(suggestion.name)}</strong>${
      suggestion.email ? ` &lt;${esc(suggestion.email)}&gt;` : ""
    }</p>
           <p><strong>${esc(suggestion.title)}</strong></p>
           <p style="white-space:pre-wrap">${esc(suggestion.body)}</p>
           <p>Category: ${esc(suggestion.category ?? "Other")}</p>
           <p>Review in admin: <code>/admin/suggestions</code> (id ${suggestion.id})</p>`,
  }));

  return NextResponse.json({ ok: true, id: suggestion.id });
}

export async function GET() {
  const items = await prisma.suggestion.findMany({
    where: { status: { in: ["ACCEPTED", "IMPLEMENTED"] } },
    select: {
      id: true,
      name: true,
      title: true,
      body: true,
      category: true,
      status: true,
      upvotes: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ data: items });
}
