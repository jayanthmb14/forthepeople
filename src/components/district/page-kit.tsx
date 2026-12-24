/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Small plain pieces for topic pages (design v6, docs/DESIGN-SYSTEM.md).
//    IconPictogram  a share as a row of blocks (the kit Pictogram)
//    ReadingAge     the date under a reading; past its limit it says how old
//    PageActions    the last row of a page: CSV, Share, Compare
// The district layout adds "How we know this" at the end of every page, so
// a page does not repeat its sources. Words: page_pagekit.json (en, hi, kn).
"use client";

import { useTranslations } from "next-intl";
import { Clock, Download, GitCompare, type LucideIcon } from "lucide-react";
import { Toolbar, ToolbarButton } from "@/components/district/ui";
import ShareButton from "@/components/district/ShareButton";
import { CalmNote } from "@/components/district/calm-parts";
import { useClientNow } from "@/hooks/useClientNow";
import { useFormat } from "@/i18n/client";
import { calendarDaysAgoIST } from "@/lib/utils/timeAgo";

export { IconPictogram } from "@/components/district/calm-parts";
export { useClientNow };

/** Calendar days (India) between a timestamp and `now` (0 when either is unknown). */
export function ageInDays(at: string | Date | null | undefined, now: number): number {
  return now ? (calendarDaysAgoIST(at, now) ?? 0) : 0;
}

/** True when a reading is older than `maxAgeHours` (false while `now` is unknown). */
export function isOlderThan(at: string | Date | null | undefined, maxAgeHours: number, now: number): boolean {
  if (!at || !now) return false;
  const t = new Date(at).getTime();
  if (!Number.isFinite(t)) return false;
  return now - t > maxAgeHours * 3_600_000;
}

/** A grey line icon that marks a card (the size is that of its box). */
export function IconChip({ icon: Icon, size = 40 }: { icon: LucideIcon; size?: number }) {
  return (
    <span className="ftp-icon-chip" aria-hidden>
      <Icon size={Math.round(size / 2)} strokeWidth={1.75} />
    </span>
  );
}

/**
 * The date under a big reading (temperature, dam level, mandi price).
 *
 * @prop at           When the reading was true (the source's own date).
 * @prop maxAgeHours  How old it may be and still count as current for this
 *                    module (weather 24 h, dams 72 h, mandi prices 168 h).
 * @prop what         Wording: "reading" (weather, dams) or "prices" (mandi).
 * @prop withTime     Show the time of day too (weather). Default: date only.
 */
export function ReadingAge({
  at,
  maxAgeHours,
  what = "reading",
  withTime = false,
  now: nowProp,
}: {
  at: string | Date | null | undefined;
  maxAgeHours: number;
  what?: "reading" | "prices" | "data";
  withTime?: boolean;
  /** Pass the page's clock so the line agrees with the rest of the page. */
  now?: number;
}) {
  const t = useTranslations("page_pagekit");
  const f = useFormat();
  const ownNow = useClientNow();
  const now = nowProp ?? ownNow;

  if (!at || !Number.isFinite(new Date(at).getTime())) {
    return <p className="ftp-label" style={{ fontWeight: 400 }}>{t("age.noDate")}</p>;
  }

  const day = f.date(at, { day: "numeric", month: "short", year: "numeric" });
  const when = withTime ? `${day}, ${f.time(at, { hour: "2-digit", minute: "2-digit" })}` : day;

  // Until the page knows the time (first client render), show only the date.
  if (!now || !isOlderThan(at, maxAgeHours, now)) {
    return (
      <p className="ftp-label" style={{ fontWeight: 400 }}>
        {t("age.recorded", { date: when })}
      </p>
    );
  }

  const days = ageInDays(at, now);
  return (
    <CalmNote icon={Clock} tone="warn">
      <span>
        <strong>{t(`age.${what}Stale`, { date: when })}</strong>
        {" · "}
        {days > 0 ? t("age.staleDays", { n: days }) : t("age.staleHours")}
      </span>
    </CalmNote>
  );
}

/**
 * The quiet actions row at the end of a module page.
 *
 * @prop moduleSlug  For the Compare link (/compare?module=…&a=…).
 * @prop shareText   One translated sentence for the share sheet.
 * @prop onCsv       Download handler; the CSV button shows only when given.
 * @prop csvLabel    The page's own CSV wording ("Download rain data (CSV)").
 * @prop compare     Show "Compare with another district" (default true).
 */
export function PageActions({
  locale,
  district,
  moduleSlug,
  shareText,
  onCsv,
  csvLabel,
  compare = true,
}: {
  locale: string;
  district: string;
  moduleSlug: string;
  shareText?: string;
  onCsv?: () => void;
  csvLabel?: string;
  compare?: boolean;
}) {
  const t = useTranslations("page_pagekit");
  const compareHref = `/${locale}/compare?module=${encodeURIComponent(moduleSlug)}&a=${encodeURIComponent(district)}`;
  return (
    <Toolbar label={t("actions")}>
      {onCsv && (
        <ToolbarButton icon={Download} onClick={onCsv}>
          {csvLabel ?? t("csv")}
        </ToolbarButton>
      )}
      <ShareButton text={shareText} />
      {compare && (
        <ToolbarButton icon={GitCompare} href={compareHref}>
          {t("compare")}
        </ToolbarButton>
      )}
    </Toolbar>
  );
}
