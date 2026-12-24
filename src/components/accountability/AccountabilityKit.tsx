/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Accountability kit: small plain pieces for the police, courts, file-rti,
// rti, data-sources and update-log pages (design v6, docs/DESIGN-SYSTEM.md).
//
//    TapCard, CardChip, CardList   cards that open a DetailSheet
//    SheetAction, SheetNote, SheetHeading   inside a sheet
//    ChartRow       charts side by side on laptops, one per row on phones
//    ShowAllButton  the kit button under a shortened list
//    telHref / mapsHref  tel: and map links from stored text
//
// Words come from page_accountability.json; the rest arrives translated.
"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Pill, PrimaryButton, SourcesFooter, ToolbarButton, type SourceEntry } from "@/components/district/ui";
import { CardButton, SearchBox, ThenNowBars } from "@/components/district/calm-parts";
import { PageActions } from "@/components/district/page-kit";

export { ShowAllButton } from "@/components/district/ui";

/**
 * A tel: link from a stored phone number, or null when there is no usable
 * number. Only the first number is used when several are written
 * together ("0821-2443344 / 2443355").
 */
export function telHref(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const first = phone.split(/[,/;]|\bor\b/i)[0] ?? "";
  const digits = first.replace(/[^\d+]/g, "");
  return digits.replace(/\D/g, "").length >= 3 ? `tel:${digits}` : null;
}

/** A map search link: exact point when we have it, else the name and address. */
export function mapsHref({ lat, lng, query }: { lat?: number | null; lng?: number | null; query: string }): string {
  const q = lat != null && lng != null ? `${lat},${lng}` : query;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/**
 * TapCard — a list item that is one button and opens the page's DetailSheet.
 * `emoji`, `accent` and `hueClassName` are accepted from older pages, not drawn.
 */
export function TapCard({
  title,
  titleLang,
  sub,
  children,
  onOpen,
}: {
  emoji?: string;
  title: React.ReactNode;
  titleLang?: string;
  sub?: React.ReactNode;
  children?: React.ReactNode;
  onOpen: () => void;
  accent?: string;
  hueClassName?: string;
}) {
  const t = useTranslations("page_accountability");
  return (
    <li style={{ listStyle: "none", minWidth: 0, display: "flex" }}>
      <CardButton title={title} titleLang={titleLang} sub={sub} hint={t("seeDetails")} onOpen={onOpen}>{children}</CardButton>
    </li>
  );
}

/** A short status or tag inside a card. */
export function CardChip({ children, tone }: { emoji?: string; children: React.ReactNode; tone?: "danger" | "live" | "warn" }) {
  return <Pill tone={tone} style={{ alignSelf: "flex-start", overflowWrap: "anywhere" }}>{children}</Pill>;
}

/** SheetAction — a button or link in the footer of a sheet: filled blue, or `quiet`. */
export function SheetAction({
  quiet,
  children,
  ...rest
}: {
  href?: string;
  onClick?: () => void;
  emoji?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  quiet?: boolean;
  external?: boolean;
  ariaLabel?: string;
}) {
  const Button = quiet ? ToolbarButton : PrimaryButton;
  return (
    <Button href={rest.href} onClick={rest.onClick} external={rest.external} ariaLabel={rest.ariaLabel}>
      {children}
    </Button>
  );
}

/** One small sentence inside a sheet (a caution, a note on the date). */
export function SheetNote({ children }: { children: React.ReactNode; emoji?: string }) {
  return <p className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>{children}</p>;
}

/** A small heading inside a sheet. */
export function SheetHeading({ children }: { children: React.ReactNode; emoji?: string }) {
  return <h3 className="ftp-title" style={{ marginTop: 4 }}>{children}</h3>;
}

/** Charts: two per row from about 960 px, else one; a lone chart takes the row. */
export function ChartRow({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(min(440px, 100%), 1fr))", marginTop: 24, alignItems: "start" }}>
      {children}
    </div>
  );
}

/** A list of cards in columns of at least `min` px. */
export function CardList({ children, min = 260, label }: { children: React.ReactNode; min?: number; label?: string }) {
  return (
    <ul aria-label={label} className="ftp-grid" style={{ ["--ftp-grid-min" as string]: `${min}px`, margin: 0, padding: 0, gap: 12 } as React.CSSProperties}>
      {children}
    </ul>
  );
}

/** ListSearch (old) → SearchBox of calm-parts. */
export const ListSearch = SearchBox;

/** ThenNowPicture (old) → ThenNowBars. */
export function ThenNowPicture({ emoji: _emoji, ...props }: React.ComponentProps<typeof ThenNowBars> & { emoji?: string }) {
  void _emoji;
  return <ThenNowBars {...props} />;
}

/** Registry cadence text (state-config.ts) → message key under "freq". */
const FREQ_KEY: Record<string, string> = {
  "Every 30 minutes": "every30min",
  "Every hour": "hourly",
  "Every 4 hours": "every4h",
  "Every 6 hours": "every6h",
  Daily: "daily",
  "Daily (market days)": "dailyMarket",
  Weekly: "weekly",
  Monthly: "monthly",
  Quarterly: "quarterly",
  Seasonal: "seasonal",
  Annual: "annual",
  Periodic: "periodic",
  "Post-election": "postElection",
  "On-change": "onChange",
  "As announced": "asAnnounced",
  "When the source publishes": "whenPublished",
  "Updated with each release": "withRelease",
  Static: "static",
};

/**
 * Translates a registry cadence ("Monthly", "When the source publishes")
 * into the page language. Census-style mixed cadences get one plain
 * sentence; anything unknown is shown as written.
 */
export function useCadence() {
  const t = useTranslations("page_accountability");
  return (freq: string | null | undefined): string => {
    if (!freq) return "";
    const key = FREQ_KEY[freq];
    if (key) return t(`freq.${key}`);
    if (/census|decadal/i.test(freq)) return t("freq.censusMix");
    return freq;
  };
}

/**
 * The last row of a page: links the page knows beyond the topic's own
 * sources (those are in "How we know this"), then Share and Compare.
 */
export function AccountabilityFooter({
  moduleSlug,
  locale,
  district,
  extraSources = [],
  showCompare = true,
  children,
}: {
  moduleSlug: string;
  locale: string;
  state?: string;
  district: string;
  extraSources?: SourceEntry[];
  sourceUrls?: Record<string, string>;
  showCompare?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <>
      <SourcesFooter sources={extraSources} />
      {children}
      <PageActions locale={locale} district={district} moduleSlug={moduleSlug} compare={showCompare} />
    </>
  );
}
