/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * /[locale]/india/updates: the newest India figures, month by month. The
 * month is the one the source gives; facts that rarely change (the number of
 * states, land area) are left out, because their date is a check date.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SectionTabs from "@/components/common/SectionTabs";
import { fmtDate, formatIndicatorText } from "@/components/india/format";
import s from "@/components/india/india.module.css";
import { indiaPage } from "@/components/india/page-text";
import { PageCard } from "@/components/india/parts";
import UpdateList, { type UpdateRow } from "@/components/india/UpdateList";
import { sharePreview } from "@/lib/share-preview";
import { getIndiaModuleBySlug } from "@/lib/india/india-modules";
import { getSuperCategoryBySlug } from "@/lib/india/india-super-categories";
import { monthKey, newestFigures, yearOf } from "@/lib/india/topics";

export const revalidate = 1800; // 30 minutes

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "page_india-updates" });
  const title = t("meta.title");
  const description = t("meta.description");
  return { title, description, ...sharePreview({ locale, path: "/india/updates", title, description }) };
}

export default async function IndiaUpdatesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tu, { t, rows, names, text, groupTabs }] = await Promise.all([getTranslations({ locale, namespace: "page_india-updates" }), indiaPage(locale)]);

  const list: UpdateRow[] = newestFigures(rows, 100).flatMap((row) => {
    const mod = getIndiaModuleBySlug(row.moduleSlug);
    if (!mod) return [];
    const f = text(row);
    const before = row.previousValue === null || !row.previousAsOf ? "" : ` (${tu("before", { year: yearOf(row.previousAsOf), value: formatIndicatorText(t, locale, row.previousValue, row.unit) })})`;
    // The heading is the month the source gives; the period is said when it is another one.
    const period = f.when === fmtDate(locale, row.asOf, { month: "short", year: "numeric" }) ? "" : `${f.when}, `;
    return [{
      key: `${row.moduleSlug}.${row.metricKey}`,
      href: `/${locale}/india/${row.moduleSlug}`,
      emoji: mod.emoji,
      hue: getSuperCategoryBySlug(mod.superCategory)?.hue,
      name: f.label,
      nameLang: f.labelLang,
      value: f.value,
      note: `${names.topic(mod)}, ${period}${f.source}${before}`,
      month: monthKey(row.asOf),
      monthName: fmtDate(locale, row.asOf, { month: "long", year: "numeric" }),
    }];
  });

  return (
    <main id="main-content" tabIndex={-1} className={`${s.main} ${s.stacked}`}>
      <SectionTabs mode="pages" label={t("groups")} items={groupTabs((slug) => `/${locale}/india/category/${slug}`)} />
      <div className={s.wrap}>
        <PageCard
          back={<Link href={`/${locale}/india`} className="ftp-page-back"><ArrowLeft size={16} aria-hidden /> {t("name")}</Link>}
          icon={CalendarDays}
          title={tu("title")}
          lead={list.length > 0 ? tu("lead") : tu("empty")}
        />
        {list.length > 0 && <UpdateList rows={list} />}
      </div>
    </main>
  );
}
