/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

import { NextRequest, NextResponse } from "next/server";
import { inBackground } from "@/lib/background";
import { prisma } from "@/lib/db";
import { calculateBadgeLevel } from "@/lib/badge-level";
import { errorSummary } from "@/lib/error-summary";
import { alertPaymentReceived } from "@/lib/admin-alerts";
import { capturedPaymentFromRazorpay, expiryOnCancel, isOneTimeGift, paidPeriodEnd, PLATFORM, subscriptionExpiry, validRazorpaySignature } from "@/lib/supporter-payment";
import { checkoutFor, createSubscriptionSupporter, recordOneTimePayment } from "@/lib/record-supporter-payment";
import { bustSupporterCaches } from "@/lib/supporter-cache";

export async function POST(req: NextRequest) {
  // Not set up: answer 503 so Razorpay keeps the event and sends it again.
  // This used to say 200 "skipped", and every event was lost for good.
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[razorpay-webhook] RAZORPAY_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  // Verify signature (timing-safe)
  const body = await req.text();
  const signature = req.headers.get("x-razorpay-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }
  if (!validRazorpaySignature(body, signature, webhookSecret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: {
    event: string;
    payload: {
      payment?: { entity: Record<string, unknown> };
      subscription?: { entity: Record<string, unknown> };
    };
  };
  try {
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const event = payload.event;
  const paymentEntity = payload.payload?.payment?.entity;
  const subscriptionEntity = payload.payload?.subscription?.entity;

  try {
    let gift = false;
    // ── Payment events (one-time) ─────────────────────────────
    if (event === "payment.captured" && paymentEntity) {
      const paymentId = String(paymentEntity.id ?? "");
      // A subscription recurring charge fires BOTH `payment.captured` AND
      // `subscription.charged`. The latter updates the existing supporter
      // (linked via razorpaySubscriptionId). The former would otherwise
      // CREATE a brand-new Supporter row with name=phone-number, producing
      // a duplicate per monthly debit. Detect subscription charges via
      // `invoice_id` (set by Razorpay on every recurring debit) and skip
      // the create-side. The subscription.charged handler refreshes
      // expiresAt + badgeLevel.
      const isSubscriptionCharge = !!paymentEntity.invoice_id;
      if (isSubscriptionCharge) {
        // Just update if the row already exists — never create.
        await prisma.supporter.updateMany({
          where: { paymentId },
          data: { status: "success" },
        });
      } else if (isOneTimeGift(paymentEntity)) {
        // The Razorpay account also takes payments made elsewhere: a gift is one
        // this site's checkout started. The reconcile job looks further, at the order.
        const payment = capturedPaymentFromRazorpay(paymentEntity);
        const checkout = await checkoutFor(payment.orderId);
        const ours = checkout !== null || (paymentEntity.notes as Record<string, unknown> | null | undefined)?.platform === PLATFORM;
        // Same row as /api/payment/verify writes (whichever runs first
        // creates it): the name, visibility, message and tier typed at
        // checkout, never the payer's phone or e-mail as a name, and the
        // expiry the amount earns (src/lib/supporter-payment.ts).
        if (ours) gift = await recordOneTimePayment(payment, checkout);
      }
    } else if (event === "payment.failed" && paymentEntity) {
      // Policy (2026-04-25): no successful payment = no DB row.
      // If a Supporter was somehow created for this payment (e.g. earlier
      // code path), delete it. Never create a new row on payment.failed.
      const paymentId = String(paymentEntity.id ?? "");
      if (paymentId) {
        const deleted = await prisma.supporter.deleteMany({
          where: { paymentId, status: { not: "success" } },
        });
        if (deleted.count > 0) {
          console.log(`[razorpay-webhook] payment.failed — deleted ${deleted.count} orphan Supporter row(s) for payment ${paymentId}`);
        }
      }

    // ── Subscription events ───────────────────────────────────
    } else if (
      (event === "subscription.activated" || event === "subscription.authenticated") &&
      subscriptionEntity
    ) {
      // E-mandate auth completed on Razorpay's side. The client-side
      // verify-subscription handler usually creates the Supporter row
      // first; if the user closed the browser before it ran, the row
      // is missing. Mark any existing row active; never invent a new
      // one here (we don't have name/email/social/etc. — those come
      // from the verify-subscription body or notes).
      const subId = String(subscriptionEntity.id);
      await prisma.supporter.updateMany({
        where: { razorpaySubscriptionId: subId },
        data: {
          subscriptionStatus: "active",
          // A mandate alone is not a gift: listed once a month has been paid.
          ...(Number(subscriptionEntity.paid_count) > 0 ? { status: "success" } : {}),
          activatedAt: new Date(),
        },
      });
    } else if (event === "subscription.charged" && subscriptionEntity) {
      const subId = String(subscriptionEntity.id);
      const supporter = await prisma.supporter.findFirst({
        where: { razorpaySubscriptionId: subId },
      });
      if (supporter) {
        const badgeLevel = calculateBadgeLevel(supporter.activatedAt);
        await prisma.supporter.update({
          where: { id: supporter.id },
          data: {
            subscriptionStatus: "active",
            status: "success",
            // Razorpay's own end of the paid period (plus grace); the
            // 30 days are only for an event without one.
            expiresAt: subscriptionExpiry(subscriptionEntity.current_end) ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            badgeLevel,
          },
        });
      } else {
        // The browser never came back after checkout: build the row from the
        // subscription's notes. This event means money was taken.
        await createSubscriptionSupporter(
          { ...subscriptionEntity, status: "active" },
          paymentEntity?.id ? String(paymentEntity.id) : null,
        );
      }
    } else if ((event === "subscription.halted" || event === "subscription.cancelled") && subscriptionEntity) {
      // A stopped subscription stays on the wall until the end of the period
      // already paid for, then the sponsor lists' expiry filter drops it.
      // Before, only the status changed and expiresAt stayed empty, so
      // cancelled District Champions were shown for months.
      const subId = String(subscriptionEntity.id);
      const rows = await prisma.supporter.findMany({
        where: { razorpaySubscriptionId: subId },
        select: { id: true, expiresAt: true },
      });
      for (const row of rows) {
        await prisma.supporter.update({
          where: { id: row.id },
          data: {
            subscriptionStatus: event === "subscription.halted" ? "expired" : "cancelled",
            expiresAt: expiryOnCancel(paidPeriodEnd(subscriptionEntity), row.expiresAt),
          },
        });
      }
    } else if (event === "subscription.paused" && subscriptionEntity) {
      const subId = String(subscriptionEntity.id);
      await prisma.supporter.updateMany({
        where: { razorpaySubscriptionId: subId },
        data: { subscriptionStatus: "paused" },
      });
    }

    // Alert on successful payment
    if (gift) {
      inBackground(alertPaymentReceived(Number(paymentEntity?.amount ?? 0), "One-time"));
    }

    // Clear every supporter list so the walls show the change at once
    await bustSupporterCaches();

    return NextResponse.json({ ok: true, event });
  } catch (err) {
    console.error("[razorpay-webhook]", errorSummary(err));
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }
}
