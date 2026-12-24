/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Feature Voting API
// GET  /api/features            — list all features with vote counts
// POST /api/features?id=xxx     — vote for a feature (fingerprint-deduped)
// ═══════════════════════════════════════════════════════════
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getClientIp, hashIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

// Votes are public writes: 20 per hour per address.
const VOTE_LIMIT = 20;
const VOTE_WINDOW_SECONDS = 60 * 60;
// One vote per idea from one browser (address + User-Agent). The User-Agent can
// be changed at will, so one address also has a cap per idea a month: more than
// one, because many people on a mobile network share an address.
const VOTES_PER_ADDRESS = 10;
const VOTES_PER_ADDRESS_SECONDS = 30 * 24 * 60 * 60;

export async function GET() {
  const features = await prisma.featureRequest.findMany({
    orderBy: [{ votes: "desc" }, { priority: "desc" }],
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      icon: true,
      votes: true,
      status: true,
      priority: true,
    },
  });
  return NextResponse.json({ features });
}

export async function POST(req: NextRequest) {
  const rl = await rateLimit(`feature-vote:${hashIp(getClientIp(req))}`, VOTE_LIMIT, VOTE_WINDOW_SECONDS);
  if (!rl.success) {
    return NextResponse.json(
      { error: `Rate limit — max ${VOTE_LIMIT} votes per hour.` },
      { status: 429, headers: { "Retry-After": String(VOTE_WINDOW_SECONDS) } }
    );
  }

  const featureId = req.nextUrl.searchParams.get("id");
  if (!featureId || !/^[\w-]{1,64}$/.test(featureId)) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const feature = await prisma.featureRequest.findUnique({ where: { id: featureId } });
  if (!feature) {
    return NextResponse.json({ error: "Feature not found" }, { status: 404 });
  }

  const fingerprint = hashIp(getClientIp(req), req.headers.get("user-agent") ?? "unknown");

  // Check for existing vote
  const existing = await prisma.featureVote.findUnique({
    where: { featureId_fingerprint: { featureId, fingerprint } },
  });
  if (existing) {
    return NextResponse.json({ error: "Already voted", votes: feature.votes }, { status: 409 });
  }

  const cap = await rateLimit(`feature-vote:${featureId}:${hashIp(getClientIp(req))}`, VOTES_PER_ADDRESS, VOTES_PER_ADDRESS_SECONDS);
  if (!cap.success) {
    return NextResponse.json({ error: "Too many votes from this network", votes: feature.votes }, { status: 429 });
  }

  // Record vote + increment counter in a transaction
  let updated: { votes: number };
  try {
    [, updated] = await prisma.$transaction([
      prisma.featureVote.create({ data: { featureId, fingerprint } }),
      prisma.featureRequest.update({
        where: { id: featureId },
        data: { votes: { increment: 1 } },
        select: { votes: true },
      }),
    ]);
  } catch (err) {
    // Two taps at the same moment: the unique key let one through.
    if ((err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "Already voted", votes: feature.votes }, { status: 409 });
    }
    throw err;
  }

  return NextResponse.json({ success: true, votes: updated.votes });
}
