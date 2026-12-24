/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Brings the supporter wall in line with what Razorpay actually holds, with
// no webhook and no browser needed. Read-only towards Razorpay (GETs only).
//
//  1. Captured one-time payments of the last N days with no Supporter row are
//     recorded (same writer as the verify route and the webhook).
//  2. Every subscription's row takes its real status and paid-until date; a
//     paid subscription with no row is added from its notes.
//  3. A gift that was refunded in full is taken off the wall and the totals.
//
// No supporter is deleted, and only counts are returned: no names, contacts or
// ids. Checkouts that were started and never paid are deleted after a while.

import { prisma } from "@/lib/db";
import { calculateBadgeLevel } from "@/lib/badge-level";
import {
  capturedPaymentFromRazorpay,
  isMonthlyTier,
  subscriptionState,
  subscriptionSupporterData,
} from "@/lib/supporter-payment";
import { addedByHand, checkoutFor, createSubscriptionSupporter, recordOneTimePayment } from "@/lib/record-supporter-payment";

const API = "https://api.razorpay.com/v1";
const PAGE = 100; // Razorpay's largest page
const MAX_PAGES = 100;
const PLATFORM = "forthepeople.in";
/**
 * How far back payments are read: the longest a one-time gift is listed
 * (contribution-expiry.ts), so a refund at any time in it is noticed.
 */
export const LOOK_BACK_DAYS = 90;
/** An unpaid checkout holds a name and an e-mail. It is kept a little longer than payments are read, because it names a missed payment's supporter. */
const UNPAID_CHECKOUT_DAYS = LOOK_BACK_DAYS + 10;
/** A row typed in by hand this close to the payment is the same gift. */
const SAME_GIFT_MS = 7 * 86_400_000;

type Entity = Record<string, unknown>;

export interface ReconcileReport {
  payments: { seen: number; recorded: number; alreadyThere: number; notOurs: number; skipped: number; review: number; refunded: number };
  /** Checkouts started long ago and never paid, deleted. */
  unpaidCheckouts: number;
  subscriptions: { seen: number; created: number; updated: number; unchanged: number; skipped: number; review: number };
  /** Items that could not be processed; the rest still ran. */
  failed: number;
  /** True when a list was longer than we page through. */
  truncated: boolean;
}

async function get(path: string): Promise<Entity> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error("Razorpay keys are not set");
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}` },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  // Only the status: an error body must not end up in logs.
  if (!res.ok) throw new Error(`Razorpay GET ${path.split("?")[0]} answered ${res.status}`);
  return (await res.json()) as Entity;
}

/** Every item of a Razorpay list, page by page. */
async function listAll(resource: string, query: string, report: ReconcileReport): Promise<Entity[]> {
  const all: Entity[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const body = await get(`/${resource}?count=${PAGE}&skip=${page * PAGE}${query}`);
    const items = Array.isArray(body.items) ? (body.items as Entity[]) : [];
    all.push(...items);
    if (items.length < PAGE) return all;
  }
  report.truncated = true;
  return all;
}

const platformOf = (e: Entity) => (e.notes as Entity | undefined)?.platform;

async function reconcilePayment(item: Entity, dryRun: boolean, report: ReconcileReport): Promise<void> {
  const tally = report.payments;
  const payment = capturedPaymentFromRazorpay(item);
  // A full refund reads status "refunded"; a part refund stays "captured". One-time
  // gifts only: a mandate's small test charge is always refunded.
  if (payment.paymentId && !payment.invoiceId && payment.amountPaise > 0 && Number(item.amount_refunded ?? 0) >= payment.amountPaise) {
    const gift = { OR: [{ paymentId: payment.paymentId }, { referenceNumber: payment.paymentId }], isRecurring: false, status: "success" };
    const row = await prisma.supporter.findFirst({ where: gift, select: { id: true } });
    if (!row) tally.skipped++;
    else {
      if (!dryRun) await prisma.supporter.update({ where: { id: row.id }, data: { status: "refunded" } });
      tally.refunded++;
    }
    return;
  }
  // Monthly debits carry an invoice id (the subscription's row covers them).
  // Refunded money and other currencies are not shown as rupees received.
  if (
    item.status !== "captured" ||
    !payment.paymentId ||
    payment.invoiceId ||
    Number(item.amount_refunded ?? 0) > 0 ||
    (payment.currency ?? "INR") !== "INR" ||
    // A card mandate's first charge carries the subscription's notes.
    isMonthlyTier((item.notes as Entity | undefined)?.tier)
  ) {
    tally.skipped++;
    return;
  }

  const existing = await prisma.supporter.findFirst({
    where: { OR: [{ paymentId: payment.paymentId }, { referenceNumber: payment.paymentId }] },
    select: { id: true },
  });
  if (existing) {
    tally.alreadyThere++;
    return;
  }

  // Ours only if our own checkout made the order, or Razorpay's notes say so.
  const checkout = await checkoutFor(payment.orderId);
  let ours = checkout !== null || platformOf(item) === PLATFORM;
  if (!ours && payment.orderId) {
    ours = platformOf(await get(`/orders/${encodeURIComponent(payment.orderId)}`)) === PLATFORM;
  }
  if (!ours) {
    tally.notOurs++;
    return;
  }

  const who = { email: payment.email ?? checkout?.email, phone: payment.contact };
  if (await addedByHand(who, {
    isRecurring: false,
    amount: payment.amountPaise / 100,
    // The same sum given again months later is a second gift, not this one.
    createdAt: { gte: new Date(payment.paidAt.getTime() - SAME_GIFT_MS), lte: new Date(payment.paidAt.getTime() + SAME_GIFT_MS) },
  })) {
    tally.review++;
    return;
  }
  if (dryRun || (await recordOneTimePayment(payment, checkout))) tally.recorded++;
  else tally.skipped++;
}

async function reconcileSubscription(sub: Entity, dryRun: boolean, now: Date, report: ReconcileReport): Promise<void> {
  const tally = report.subscriptions;
  const id = typeof sub.id === "string" ? sub.id : "";
  if (!id) {
    tally.skipped++;
    return;
  }
  const rows = await prisma.supporter.findMany({
    where: { razorpaySubscriptionId: id },
    select: { id: true, expiresAt: true, subscriptionStatus: true, activatedAt: true, badgeLevel: true, status: true },
  });

  if (rows.length === 0) {
    if (dryRun) {
      // Count what would be added without writing.
      if (subscriptionSupporterData(sub, now)) tally.created++;
      else tally.skipped++;
      return;
    }
    tally[await createSubscriptionSupporter(sub)]++;
    return;
  }

  for (const row of rows) {
    const state = subscriptionState(sub, row.expiresAt, now);
    // The checkout was finished before the first month was charged.
    const nowPaid = row.status === "pending" && Number(sub.paid_count) > 0;
    if (!state) {
      tally.unchanged++;
      continue;
    }
    const badgeLevel =
      state.subscriptionStatus === "active" ? (calculateBadgeLevel(row.activatedAt) ?? row.badgeLevel) : row.badgeLevel;
    if (
      !nowPaid &&
      state.subscriptionStatus === row.subscriptionStatus &&
      state.expiresAt?.getTime() === row.expiresAt?.getTime() &&
      badgeLevel === row.badgeLevel
    ) {
      tally.unchanged++;
      continue;
    }
    if (!dryRun) await prisma.supporter.update({ where: { id: row.id }, data: { ...state, badgeLevel, ...(nowPaid ? { status: "success" } : {}) } });
    tally.updated++;
  }
}

export async function reconcilePayments(options: { days: number; dryRun?: boolean; now?: Date }): Promise<ReconcileReport> {
  const { days, dryRun = false, now = new Date() } = options;
  const report: ReconcileReport = {
    payments: { seen: 0, recorded: 0, alreadyThere: 0, notOurs: 0, skipped: 0, review: 0, refunded: 0 },
    unpaidCheckouts: 0,
    subscriptions: { seen: 0, created: 0, updated: 0, unchanged: 0, skipped: 0, review: 0 },
    failed: 0,
    truncated: false,
  };

  // One bad item (say a district id that no longer exists) must not stop the rest.
  const each = async (items: Entity[], run: (item: Entity) => Promise<void>) => {
    for (const item of items) {
      try {
        await run(item);
      } catch (err) {
        report.failed++;
        // The error's kind only: a database message can quote the row.
        console.error("[reconcile-payments] one item failed:", err instanceof Error ? err.name : "unknown");
      }
    }
  };

  const from = Math.floor(now.getTime() / 1000) - days * 24 * 60 * 60;
  const payments = await listAll("payments", `&from=${from}`, report);
  report.payments.seen = payments.length;
  await each(payments, (p) => reconcilePayment(p, dryRun, report));

  // All subscriptions, not only recent ones: an old one can be cancelled today.
  const subscriptions = await listAll("subscriptions", "", report);
  report.subscriptions.seen = subscriptions.length;
  await each(subscriptions, (s) => reconcileSubscription(s, dryRun, now, report));

  const abandoned = { status: "created", createdAt: { lt: new Date(now.getTime() - UNPAID_CHECKOUT_DAYS * 86_400_000) } };
  report.unpaidCheckouts = dryRun
    ? await prisma.contribution.count({ where: abandoned })
    : (await prisma.contribution.deleteMany({ where: abandoned })).count;

  return report;
}
