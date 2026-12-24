/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// What /api/data/contributors may say about one supporter. Everything here is
// published for anyone to download, so it holds no contact details, no database
// id (ours contain the time the row was made) and no time of day.
//
// Someone who asked not to be named must not be found by the back door either:
// an exact sum and minute is enough for whoever saw the bank message. Their row
// carries the month and the level of the gift, nothing closer.

import { createHash } from "crypto";
import { calculateBadgeLevel, getMonthsActive } from "@/lib/badge-level";
import { TIER_CONFIG } from "@/lib/constants/razorpay-plans";
import { ANONYMOUS_NAME, MASKED_NAME, publicDisplayName } from "@/lib/supporter-name";

export interface PublicContributor {
  /** Only to tell rows apart: not the database id. */
  id: string;
  name: string;
  /** Rupees, for a named one-time gift. Null for monthly plans and for anyone not named. */
  amount: number | null;
  /** For a one-time gift without a name: the plan level it reaches, in rupees (0, 99, 999 …). */
  amountFrom?: number;
  tier: string;
  badgeType: string | null;
  badgeLevel: string | null;
  socialLink: string | null;
  socialPlatform: string | null;
  districtId: string | null;
  stateId: string | null;
  districtName: string | null;
  stateName: string | null;
  districtSlug: string | null;
  stateSlug: string | null;
  /** YYYY-MM-DD in India; YYYY-MM for anyone not named. */
  activatedAt: string | null;
  /** YYYY-MM-DD in India; null for anyone not named (it gives away the day they paid). */
  expiresAt: string | null;
  isRecurring: boolean;
  monthsActive: number;
  message: string | null;
  /** YYYY-MM-DD in India; YYYY-MM for anyone not named. */
  createdAt: string;
}

export interface StoredSupporter {
  id: string;
  name: string;
  amount: number;
  tier: string;
  badgeType: string | null;
  badgeLevel: string | null;
  socialLink: string | null;
  socialPlatform: string | null;
  districtId: string | null;
  stateId: string | null;
  activatedAt: Date | null;
  expiresAt: Date | null;
  isRecurring: boolean;
  message: string | null;
  isPublic: boolean;
  createdAt: Date;
  sponsoredDistrict?: { name: string; slug: string; state?: { name: string; slug: string } | null } | null;
  sponsoredState?: { name: string; slug: string } | null;
}

const LEVELS = ["founder", "patron", "state", "district"].map((tier) => TIER_CONFIG[tier].amount);
const levelReached = (rupees: number) => LEVELS.find((from) => rupees >= from) ?? 0;

const IST_MS = 5.5 * 60 * 60 * 1000;
const dayInIndia = (d: Date) => new Date(d.getTime() + IST_MS).toISOString().slice(0, 10);

export function toPublicContributor(s: StoredSupporter): PublicContributor {
  const name = publicDisplayName(s.name, s.isPublic);
  const unnamed = name === ANONYMOUS_NAME || name === MASKED_NAME;
  const day = (d: Date) => dayInIndia(d).slice(0, unnamed ? 7 : 10);
  return {
    id: createHash("sha256").update(s.id).digest("hex").slice(0, 12),
    name,
    amount: s.isRecurring || unnamed ? null : s.amount,
    ...(unnamed && !s.isRecurring ? { amountFrom: levelReached(s.amount) } : {}),
    tier: s.tier,
    badgeType: s.badgeType,
    badgeLevel: s.badgeLevel ?? calculateBadgeLevel(s.activatedAt),
    socialLink: unnamed ? null : s.socialLink,
    socialPlatform: unnamed ? null : s.socialPlatform,
    districtId: s.districtId,
    stateId: s.stateId,
    districtName: s.sponsoredDistrict?.name ?? null,
    stateName: s.sponsoredState?.name ?? s.sponsoredDistrict?.state?.name ?? null,
    districtSlug: s.sponsoredDistrict?.slug ?? null,
    stateSlug: s.sponsoredState?.slug ?? s.sponsoredDistrict?.state?.slug ?? null,
    activatedAt: s.activatedAt && day(s.activatedAt),
    expiresAt: s.expiresAt && !unnamed ? dayInIndia(s.expiresAt) : null,
    isRecurring: s.isRecurring,
    monthsActive: getMonthsActive(s.activatedAt),
    message: unnamed ? null : s.message,
    createdAt: day(s.createdAt),
  };
}

/** Rows sorted by amount: gifts without a name go last, or their neighbours would give the sum away. */
export function unnamedLast(a: PublicContributor, b: PublicContributor): number {
  return Number(a.amountFrom !== undefined) - Number(b.amountFrom !== undefined);
}
