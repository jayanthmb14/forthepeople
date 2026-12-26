/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { errorSummary, responseSummary } from "@/lib/error-summary";
import { TIER_CONFIG } from "@/lib/constants/razorpay-plans";
import { subscriptionNotes } from "@/lib/supporter-payment";
import { validateContributorName } from "@/lib/validators/contributor-name";
import { validateSupporterMessage } from "@/lib/validators/supporter-message";
import { checkEmail } from "@/lib/validators/email";
import { readBody, NOT_A_FORM } from "@/lib/read-body";
import { getClientIp, hashIp, rateLimit } from "@/lib/rate-limit";

// Each call creates a Razorpay plan + subscription: 10 per hour per hashed IP.
// Same limiter key as create-order (see the note there). Fails open when
// the counter cannot be read.
const ORDER_LIMIT = 10;
const ORDER_WINDOW_SECONDS = 60 * 60;

/** The district and its state, or the state alone, as the database has them; null when an id is unknown. */
async function knownPlace(districtId: unknown, stateId: unknown): Promise<{ districtId: string | null; stateId: string | null } | null> {
  if (districtId) {
    if (typeof districtId !== "string") return null;
    const district = await prisma.district.findUnique({ where: { id: districtId }, select: { stateId: true } });
    return district && { districtId, stateId: district.stateId };
  }
  if (stateId) {
    if (typeof stateId !== "string") return null;
    const state = await prisma.state.findUnique({ where: { id: stateId }, select: { id: true } });
    return state && { districtId: null, stateId };
  }
  return { districtId: null, stateId: null };
}

export async function POST(req: NextRequest) {
  const rl = await rateLimit(`payment-order:${hashIp(getClientIp(req))}`, ORDER_LIMIT, ORDER_WINDOW_SECONDS);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Too many payment attempts. Please try again in an hour." },
      { status: 429, headers: { "Retry-After": String(ORDER_WINDOW_SECONDS) } }
    );
  }

  try {
    const body = await readBody(req);
    if (!body) return NextResponse.json({ error: NOT_A_FORM }, { status: 400 });
    const { tier, amount, name, email, phone, districtId, stateId, socialLink, message } = body as {
      tier: string;
      amount: number;
      name: string;
      email?: unknown;
      phone?: unknown;
      districtId?: unknown;
      stateId?: unknown;
      socialLink?: unknown;
      message?: string;
    };

    // Validate phone (required for subscriptions — UPI AutoPay / e-mandate
    // needs a verified contact). 10-digit Indian number, strip +91 prefix.
    const phoneDigits = (typeof phone === "string" ? phone : "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (phoneDigits.length !== 10) {
      return NextResponse.json(
        { error: "Valid 10-digit phone number is required for subscriptions" },
        { status: 400 }
      );
    }

    const nameResult = validateContributorName(name);
    if (!nameResult.ok) {
      return NextResponse.json({ error: nameResult.reason }, { status: 400 });
    }
    const cleanedName = nameResult.cleaned;

    const messageResult = validateSupporterMessage(message);
    if (!messageResult.ok) {
      return NextResponse.json({ error: messageResult.reason }, { status: 400 });
    }
    const cleanedMessage = messageResult.cleaned;

    const payer = checkEmail(email);
    if (!payer.ok) {
      return NextResponse.json({ error: payer.reason }, { status: 400 });
    }

    const tierConfig = Object.hasOwn(TIER_CONFIG, tier) ? TIER_CONFIG[tier] : null;
    if (!tierConfig || !tierConfig.isRecurring) {
      return NextResponse.json({ error: "Invalid subscription tier" }, { status: 400 });
    }

    // Validate amount against tier bounds
    if (!Number.isFinite(amount) || amount < tierConfig.minAmount || amount > tierConfig.maxAmount) {
      return NextResponse.json(
        { error: `Amount must be between ₹${tierConfig.minAmount} and ₹${tierConfig.maxAmount.toLocaleString("en-IN")}` },
        { status: 400 }
      );
    }

    // Validate district/state requirements
    if (tierConfig.requiresDistrict && !districtId) {
      return NextResponse.json({ error: "District selection is required for this tier" }, { status: 400 });
    }
    if (tierConfig.requiresState && !stateId) {
      return NextResponse.json({ error: "State selection is required for this tier" }, { status: 400 });
    }

    // The place must exist, for every tier: an unknown id is only found out when
    // the row is written, after the money is taken. The state is the district's.
    const known = await knownPlace(districtId, stateId);
    if (!known) {
      return NextResponse.json({ error: "Unknown district or state" }, { status: 400 });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return NextResponse.json({ error: "Payment not configured" }, { status: 500 });
    }
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    // ── Create a one-off Razorpay plan with the user's exact amount ──
    const planRes = await fetch("https://api.razorpay.com/v1/plans", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        period: "monthly",
        interval: 1,
        item: {
          name: `FTP ${tierConfig.name} ₹${amount}/mo`,
          amount: Math.round(amount * 100), // paise
          currency: "INR",
          description: tierConfig.description,
        },
      }),
    });

    if (!planRes.ok) {
      console.error("[create-subscription] Plan creation failed:", await responseSummary(planRes));
      return NextResponse.json({ error: "Failed to create plan" }, { status: 500 });
    }

    const plan = await planRes.json();

    // Create Razorpay subscription using the dynamic plan
    const subRes = await fetch("https://api.razorpay.com/v1/subscriptions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        plan_id: plan.id,
        total_count: 120, // up to 10 years
        customer_notify: 1, // Razorpay sends payment confirmation SMS + email
        notify_info: {
          notify_email: payer.email ?? undefined,
          notify_phone: `+91${phoneDigits}`,
        },
        // verify-subscription reads tier, amount and place back from these.
        notes: subscriptionNotes({
          name: cleanedName,
          email: payer.email,
          phone: phoneDigits,
          tier,
          amount,
          districtId: known.districtId,
          stateId: known.stateId,
          socialLink: typeof socialLink === "string" ? socialLink : null,
          message: cleanedMessage,
        }),
      }),
    });

    if (!subRes.ok) {
      console.error("[create-subscription] Razorpay subscription error:", await responseSummary(subRes));
      return NextResponse.json({ error: "Failed to create subscription" }, { status: 500 });
    }

    const data = await subRes.json();

    return NextResponse.json({
      subscriptionId: data.id,
      planId: plan.id,
      amount,
      shortUrl: data.short_url,
    });
  } catch (err) {
    console.error("[create-subscription]", errorSummary(err));
    return NextResponse.json({ error: "Failed to create subscription" }, { status: 500 });
  }
}
