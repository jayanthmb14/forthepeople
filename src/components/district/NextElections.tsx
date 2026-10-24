/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ═══════════════════════════════════════════════════════════════════════
//  NextElections — "Next elections for {district} voters" (Elections page)
// ═══════════════════════════════════════════════════════════════════════
//  One card per election that concerns the district's voters: Lok Sabha,
//  state assembly, then the city/town and village/block/district councils.
//  Each card says who, a status pill ("Due by May 2028" · "Court order:
//  December 2026" · "Not yet announced" · "No election"), one plain note
//  and its sources. A date is shown only when the law or an official source
//  fixes it (src/lib/next-elections.ts); otherwise "not yet announced",
//  never a guessed day. A line at the foot says when the statuses were last
//  checked.
//
//  Text: "page_elections" namespace, `next.*` (en / hi / kn).
"use client";

import { useTranslations } from "next-intl";
import { Building2, Home, Landmark, Vote, type LucideIcon } from "lucide-react";
import { Card, Pill, Section, SourcePill } from "@/components/district/ui";
import type { Tone } from "@/components/district/ui";
import { useFormat } from "@/i18n/client";
import { NEXT_ELECTIONS_CHECKED, nextElectionsFor, type NextElectionItem, type NextElectionKind, type NextElectionLevel } from "@/lib/next-elections";

const LEVEL_ICON: Record<NextElectionLevel, LucideIcon> = {
  lokSabha: Landmark,
  assembly: Vote,
  urban: Building2,
  rural: Home,
};

const KIND_TONE: Record<NextElectionKind, Tone> = {
  dueBy: "brand",
  courtOrder: "brand",
  notAnnounced: "neutral",
  none: "neutral",
};

function NextElectionCard({ item }: { item: NextElectionItem }) {
  const t = useTranslations("page_elections");
  const f = useFormat();
  const Icon = LEVEL_ICON[item.level];

  // "May 2028", or just "2031" when only the year is fixed.
  const when = item.due
    ? item.due.month
      ? f.date(new Date(Date.UTC(item.due.year, item.due.month - 1, 1)), { month: "long", year: "numeric" })
      : String(item.due.year)
    : "";

  return (
    <Card as="article" padding={16} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <span className="ftp-icon-chip" aria-hidden style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0 }}>
          <Icon size={18} />
        </span>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 12, lineHeight: "16px", color: "var(--ftp-text-2)" }}>{t(`next.levels.${item.level}`)}</p>
          <h3 className="ftp-title" style={{ margin: "2px 0 0", fontSize: 16, lineHeight: "22px", fontWeight: 650, color: "var(--ftp-text)" }}>
            {t(`next.items.${item.id}.name`)}
          </h3>
        </div>
      </div>
      <div>
        <Pill tone={KIND_TONE[item.kind]}>{t(`next.kinds.${item.kind}`, { when })}</Pill>
      </div>
      <p style={{ margin: 0, fontSize: 14, lineHeight: "21px", color: "var(--ftp-text)" }}>{t(`next.items.${item.id}.note`)}</p>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", minWidth: 0, marginTop: "auto" }}>
        <span style={{ fontSize: 12, lineHeight: "16px", color: "var(--ftp-text-2)" }}>{t("next.sources")}:</span>
        {item.sources.map((s) => (
          <SourcePill key={s.href} label={s.label} href={s.href} />
        ))}
      </div>
    </Card>
  );
}

export default function NextElections({ stateSlug, districtSlug, districtName }: { stateSlug: string; districtSlug: string; districtName: string }) {
  const t = useTranslations("page_elections");
  const f = useFormat();
  const items = nextElectionsFor(stateSlug, districtSlug);
  // A district we have not checked shows nothing rather than a guess.
  if (items.length === 0) return null;
  return (
    <Section title={t("next.title", { name: districtName })}>
      <p className="ftp-body" style={{ margin: "-6px 0 12px", color: "var(--ftp-text-2)", fontSize: 14, lineHeight: "21px" }}>
        {t("next.lead")}
      </p>
      <div className="ftp-grid" style={{ ["--ftp-grid-min" as string]: "300px" } as React.CSSProperties}>
        {items.map((item) => (
          <NextElectionCard key={item.id} item={item} />
        ))}
      </div>
      <p style={{ margin: "12px 0 0", fontSize: 12, lineHeight: "18px", color: "var(--ftp-text-2)" }}>
        {t("next.checked", { date: f.date(`${NEXT_ELECTIONS_CHECKED}T12:00:00+05:30`, { day: "numeric", month: "long", year: "numeric" }) })}
      </p>
    </Section>
  );
}
