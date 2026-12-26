/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The ONE writer of Supporter rows for one-time Razorpay payments, used by
// /api/payment/verify (the browser, right after paying), the Razorpay
// webhook (payment.captured, when the browser never came back), the
// reconcile job and the admin "Sync" button. It also writes the row of a
// monthly subscription whose checkout never came back (webhook and job).
// The rules are pure and tested in src/lib/supporter-payment.ts; this file
// only reads and writes.

import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma";
import {
  oneTimeSupporterData,
  subscriptionSupporterData,
  type CapturedPayment,
  type CheckoutAnswers,
} from "@/lib/supporter-payment";

/** What the supporter typed at checkout for this order, or null. */
export async function checkoutFor(orderId: string | null): Promise<CheckoutAnswers | null> {
  if (!orderId) return null;
  return prisma.contribution.findFirst({
    where: { razorpayOrderId: orderId },
    select: { name: true, isPublic: true, message: true, tier: true, email: true },
  });
}

/**
 * Record a captured one-time payment as its own Supporter row. Idempotent:
 * keyed by the payment id, so the verify route and the webhook can both run
 * (in either order) and an existing row only gets status "success" — it is
 * never overwritten. Returns false when no row may be written (a monthly
 * subscription debit, no payment id, no amount, refunded).
 *
 * `checkout` may be passed when the caller already has the order's
 * Contribution; otherwise it is looked up by order id.
 */
export async function recordOneTimePayment(payment: CapturedPayment, checkout?: CheckoutAnswers | null): Promise<boolean> {
  const answers = checkout !== undefined ? checkout : await checkoutFor(payment.orderId);
  const data = oneTimeSupporterData(payment, answers);
  if (!data) return false;
  // A gift refunded in full stays off the wall, also when its checkout or event is sent again.
  const existing = await prisma.supporter.findUnique({ where: { paymentId: data.paymentId }, select: { status: true } });
  if (existing?.status === "refunded") return false;
  await prisma.supporter.upsert({
    where: { paymentId: data.paymentId },
    update: { status: "success" },
    // createdAt = when they paid: a row added days later must not read "just now".
    create: { ...data, createdAt: payment.paidAt, ...(payment.raw ? { razorpayData: payment.raw as Prisma.InputJsonValue } : {}) },
  });
  return true;
}

/**
 * True when the admin already typed this supporter in by hand (same e-mail or
 * phone), so a second row from Razorpay would list and count them twice.
 */
export async function addedByHand(
  who: { email?: string | null; phone?: string | null },
  where: Prisma.SupporterWhereInput,
): Promise<boolean> {
  const same: Prisma.SupporterWhereInput[] = [];
  if (who.email) same.push({ email: { equals: who.email, mode: "insensitive" } });
  const digits = (who.phone ?? "").replace(/\D/g, "").slice(-10);
  if (digits.length === 10) same.push({ phone: { endsWith: digits } });
  if (same.length === 0) return false;
  const row = await prisma.supporter.findFirst({ where: { ...where, source: "manual", OR: same }, select: { id: true } });
  return row !== null;
}

/**
 * Add the row of a subscription that has none. The caller has already looked
 * for one by subscription id. "review": the owner has something to decide —
 * a hand-typed row looks like the same person, so nothing is written; or the
 * district in the notes does not exist, so the row is saved without a place
 * (the money was taken: it must not be lost over a wrong id).
 */
export async function createSubscriptionSupporter(
  sub: Record<string, unknown>,
  paymentId: string | null = null,
): Promise<"created" | "skipped" | "review"> {
  const fromNotes = subscriptionSupporterData(sub);
  if (!fromNotes) return "skipped";
  if (await addedByHand(fromNotes, { isRecurring: true })) return "review";
  const known = await placeExists(fromNotes);
  const data = known ? fromNotes : { ...fromNotes, districtId: null, stateId: null };
  const saved = known ? "created" : "review";
  if (!paymentId) {
    await prisma.supporter.create({ data });
    return saved;
  }
  // A row for this payment may already exist without its subscription: link
  // it, keeping the name and visibility it has.
  const { razorpaySubscriptionId, isRecurring, subscriptionStatus, expiresAt, activatedAt, tier, amount, districtId, stateId, badgeType } = data;
  await prisma.supporter.upsert({
    where: { paymentId },
    update: { razorpaySubscriptionId, isRecurring, subscriptionStatus, expiresAt, activatedAt, tier, amount, districtId, stateId, badgeType },
    create: { ...data, paymentId },
  });
  return saved;
}

async function placeExists(place: { districtId: string | null; stateId: string | null }): Promise<boolean> {
  const [district, state] = await Promise.all([
    place.districtId ? prisma.district.findUnique({ where: { id: place.districtId }, select: { id: true } }) : true,
    place.stateId ? prisma.state.findUnique({ where: { id: place.stateId }, select: { id: true } }) : true,
  ]);
  return Boolean(district && state);
}
