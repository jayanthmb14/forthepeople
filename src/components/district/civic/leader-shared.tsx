/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// Small shared pieces of the Leadership page: the level (tier) names and icons, the
// "how we checked" line, the plain-words role description and the photo.
// Text comes from the "page_leadership" namespace.
"use client";

import { Fragment, useState } from "react";
import Image from "next/image";
import { BriefcaseBusiness, Building2, Flag, Landmark, Scale, Vote, type LucideIcon } from "lucide-react";
import type { useTranslations } from "next-intl";
import type { Leader } from "@/hooks/useRealtimeData";
import type { Person } from "@/lib/leader-people";
import { getRoleDescriptionId, getRoleDescriptionIdForText } from "@/lib/constants/role-descriptions";
import { scriptLang } from "@/lib/utils/script-lang";
import { localRoleFits } from "@/lib/government-checks";
import { rolePieces } from "@/lib/role-title";

export type T = ReturnType<typeof useTranslations>;

/**
 * Top-to-bottom order of the lists: country → state → the MP and MLAs you
 * vote for → district officers → city and departments, then the courts
 * (src/lib/civic/leader-level.ts). Unknown levels follow in number order.
 */
export const LEVEL_ORDER = [1, 2, 4, 3, 5, 6];
export function orderTiers(tiers: number[]): number[] {
  const known = LEVEL_ORDER.filter((t) => tiers.includes(t));
  const rest = tiers.filter((t) => !LEVEL_ORDER.includes(t)).sort((a, b) => a - b);
  return [...known, ...rest];
}

const LEVEL_ICON: Record<number, LucideIcon> = { 1: Flag, 2: Landmark, 3: BriefcaseBusiness, 4: Vote, 5: Building2, 6: Scale };

export function tierMeta(tier: number, t: T): { label: string; hint: string; icon: LucideIcon } {
  const known = LEVEL_ORDER.includes(tier) ? tier : 5;
  return { icon: LEVEL_ICON[known], label: t(`tiers.${known}.label`), hint: t(`tiers.${known}.hint`) };
}

/** "Srirangapatna — 190" (the seat's number) as "Srirangapatna (190)". */
export function seatText(constituency: string | null | undefined): string | null {
  return constituency?.trim().replace(/\s*—\s*(\d+)$/, " ($1)") || null;
}

/** "Malavalli (SC) — 186" as "Malavalli": a place people know. */
export function seatPlace(constituency: string | null | undefined): string | null {
  return constituency?.split(/\s+—\s+/)[0].replace(/\s*\((?:SC|ST)\)/i, "").trim() || null;
}

/** A seat kept for candidates of one group: "sc", "st" or null. */
export function seatKeptFor(constituency: string | null | undefined): "sc" | "st" | null {
  const m = constituency?.match(/\((SC|ST)\)/i);
  return m ? (m[1].toLowerCase() as "sc" | "st") : null;
}

/** Where a leader's record came from, and when it was last checked. */
export function leaderProvenance(
  l: { source?: string | null; lastVerifiedAt?: string | null },
  t: T,
  fmtDate: (iso: string) => string,
): string {
  let date: string | null = null;
  if (l.lastVerifiedAt && !Number.isNaN(new Date(l.lastVerifiedAt).getTime())) date = fmtDate(l.lastVerifiedAt);
  const src = (l.source ?? "").toLowerCase();
  if (src.startsWith("http")) return date ? t("provenance.newsVerified", { date }) : t("provenance.news");
  if (src.includes("manual-research")) return date ? t("provenance.researchVerified", { date }) : t("provenance.research");
  if (src.includes("seed") || src === "manual" || !src) {
    return date ? t("provenance.seedVerified", { date }) : t("provenance.seed");
  }
  return date ? t("provenance.verified", { date }) : t("provenance.pending");
}

/** "What this person does", in plain words. A description stored on the
 *  record wins; when it is the standard text for the role, its translation
 *  is shown instead. */
export function roleDescription(l: Leader, t: T): string {
  const stored = l.roleDescription?.trim() || null;
  const roleId = stored ? getRoleDescriptionIdForText(stored) : getRoleDescriptionId(l.role);
  return roleId && t.has(`roles.${roleId}`) ? t(`roles.${roleId}`) : stored ?? t("roleFallback");
}

/** The role in the reader's language: as the record has it (ಜಿಲ್ಲಾಧಿಕಾರಿ on /kn/),
 *  and only while it still fits the English role (localRoleFits: a stale
 *  "(Chief Minister)" in the local role is not shown), else the translated
 *  post (src/lib/role-title.ts). What stays English says so. */
export function roleParts(l: Person<Leader>, t: T, locale: string, district?: string, roleLocal?: string | null): { text: string; lang?: string }[] {
  // One person, two offices: both on the same card.
  if (l.also) return [...roleParts({ ...l, also: undefined }, t, locale, district, roleLocal), ...roleParts(l.also, t, locale, district)];
  const local = roleLocal ?? l.roleLocal;
  if (local && scriptLang(local) === locale && localRoleFits(l.role, local)) return [{ text: local }];
  if (locale === "en") return [{ text: l.role }];
  const seen = new Set<string>();
  return rolePieces(l.role, district)
    .map((p) => (p.post ? { text: [t(`posts.${p.post}`), p.text].filter(Boolean).join(", ") } : { text: p.text ?? "", lang: "en" }))
    .filter((p) => !seen.has(p.text) && Boolean(seen.add(p.text)));
}

export const roleText = (...args: Parameters<typeof roleParts>): string => roleParts(...args).map((p) => p.text).join("; ");

/** The role as it is shown, each part with its language. */
export function RoleName({ parts }: { parts: { text: string; lang?: string }[] }) {
  return parts.map((p, i) => (
    <Fragment key={p.text}>
      {i > 0 && "; "}
      <span lang={p.lang}>{p.text}</span>
    </Fragment>
  ));
}

/** Placeholder rows are stored as "[To be updated]" and shown in italics. */
export function isPlaceholderName(name: string): boolean {
  return name.trim().startsWith("[");
}

/** The person's photo, when we have one. */
export function LeaderPhoto({ photoUrl, size = 56 }: { photoUrl?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (!photoUrl || failed) return null;
  return (
    <Image
      src={photoUrl}
      alt=""
      width={size}
      height={size}
      onError={() => setFailed(true)}
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
      unoptimized
    />
  );
}
