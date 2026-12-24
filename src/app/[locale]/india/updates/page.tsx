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
import { getTranslations, setRequestLocale } from "next-intl/server";
import { fmtDate, formatIndicatorText } from "@/components/india/format";
import s from "@/components/india/india.module.css";
import { indiaPage } from "@/components/india/page-text";
import UpdateList, { type UpdateRow } from "@/components/india/UpdateList";
import { languageAlternates } from "@/i18n/seo";
import { getIndiaModuleBySlug } from "@/lib/india/india-modules";
import { monthKey, newestFigures } from "@/lib/india/topics";

export const revalidate = 1800; // 30 minutes

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "page_india-updates" });
  const alternates = languageAlternates("/india/updates", locale);
  const title = t("meta.title");
  const description = t("meta.description");
  return { title, description, alternates, openGraph: { url: alternates.canonical, title, description } };
}

export default async function IndiaUpdatesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tu, { t, rows, names, text }] = await Promise.all([getTranslations({ locale, namespace: "page_india-updates" }), indiaPage(locale)]);

  const list: UpdateRow[] = newestFigures(rows, 100).flatMap((row) => {
    const mod = getIndiaModuleBySlug(row.moduleSlug);
    if (!mod) return [];
    const f = text(row);
    const before = row.previousValue === null ? "" : ` (${tu("before", { value: formatIndicatorText(t, locale, row.previousValue, row.unit) })})`;
    return [{
      key: `${row.moduleSlug}.${row.metricKey}`,
      href: `/${locale}/india/${row.moduleSlug}`,
      name: f.label,
      nameLang: f.labelLang,
      value: f.value,
      note: `${names.topic(mod)}, ${f.source}${before}`,
      month: monthKey(row.asOf),
      monthName: fmtDate(locale, row.asOf, { month: "long", year: "numeric" }),
    }];
  });

  return (
    <main id="main-content" tabIndex={-1} className={s.main}>
      <div className={s.wrap}>
        <nav className={s.crumbs} aria-label={t("crumbs")}>
          <Link href={`/${locale}/india`}>{t("name")}</Link>
        </nav>
        <header className={s.top}>
          <h1 className={s.h1}>{tu("title")}</h1>
          <p className={s.lead}>{list.length > 0 ? tu("lead") : tu("empty")}</p>
        </header>
        {list.length > 0 && <UpdateList rows={list} />}
      </div>
    </main>
  );
}
