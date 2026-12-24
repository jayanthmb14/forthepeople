/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * /[locale]/india: five figures, then ten groups of topics as plain lists
 * (docs/DESIGN-SYSTEM.md v6 §6). One figure per topic, no figure twice, and
 * topics without figures only as names at the end (src/lib/india/topics.ts).
 */

import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SectionTabs from "@/components/common/SectionTabs";
import { fmtDate } from "@/components/india/format";
import { INDIA_NS } from "@/components/india/i18n";
import s from "@/components/india/india.module.css";
import { indiaPage } from "@/components/india/page-text";
import { IndiaSection, KeyFigures, NotCollected, RowList, type KeyFigure } from "@/components/india/parts";
import { languageAlternates } from "@/i18n/seo";
import { INDIA_MODULES } from "@/lib/india/india-modules";
import { getModulesForSuperCategory, INDIA_SUPER_CATEGORIES } from "@/lib/india/india-super-categories";
import { figuresOf, listTopics, newestFigures, type Figure } from "@/lib/india/topics";

export const revalidate = 3600; // 1 hour

const SYMBOLS = ["capital", "currency", "animal", "bird", "flower", "tree"] as const;
const SYMBOLS_URL = "https://www.indianembassyzagreb.gov.in/page/national-symbols/";
const PREAMBLE_URL = "https://www.constitutionofindia.net/articles/preamble/";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: INDIA_NS });
  const alternates = languageAlternates("/india", locale);
  const title = t("meta.title");
  const description = t("meta.description");
  return { title, description, alternates, openGraph: { url: alternates.canonical, title, description } };
}

export default async function IndiaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { t, rows, names, text, topicRow, groupTabs } = await indiaPage(locale);

  // The five figures at the top.
  const find = (slug: string, key: string) => figuresOf(rows[slug] ?? []).find((r) => r.metricKey === key);
  const states = find("national-snapshot", "states_count");
  const uts = find("national-snapshot", "uts_count");
  const single = (row: Figure | undefined): KeyFigure[] => {
    if (!row) return [];
    const f = text(row);
    return [{ label: f.label, labelLang: f.labelLang, value: f.value, note: `${f.when}, ${f.source}` }];
  };
  const population = find("demographics-population", "population_total");
  const area = find("know-india-geography-physical", "area_total_million_km2");
  const gdp = find("economy-gdp", "gdp_nominal_usd_trillion");
  const languages = find("national-snapshot", "scheduled_languages");
  const top: KeyFigure[] = [
    ...single(population),
    ...single(area),
    ...single(gdp),
    ...(states && uts ? [{ ...single(states)[0], label: t("statesAndUts"), labelLang: undefined, value: `${states.value} + ${uts.value}` }] : []),
    ...single(languages),
  ];
  const shown = [population, area, gdp, states, uts, languages].filter((r) => r !== undefined);

  // Every topic at once, so a figure is used by one topic only.
  const { topics, empty } = listTopics(INDIA_MODULES, rows, shown);
  const groups = INDIA_SUPER_CATEGORIES.map((group) => ({
    group,
    rows: getModulesForSuperCategory(group.slug, INDIA_MODULES).flatMap((m) => topics.filter((x) => x.module === m)),
  })).filter((g) => g.rows.length > 0);

  const newest = newestFigures(rows, 1)[0];

  return (
    <main id="main-content" tabIndex={-1} className={s.main}>
      <div className={s.wrap}>
        <header className={s.top}>
          <h1 className={s.h1}>{t("name")}</h1>
          <p className={s.small}>{t("independent")}</p>
          <p className={s.lead}>{t("lead", { n: topics.length })}</p>
          <p className={s.small}>
            {newest && <>{t("newest", { date: fmtDate(locale, newest.asOf) })} </>}
            <Link className={`${s.link} ${s.action}`} href={`/${locale}/india/updates`}>{t("log")}</Link>
          </p>
        </header>
        <KeyFigures items={top} />
        <div className={s.gap} />
      </div>
      <SectionTabs mode="sections" label={t("groups")} items={groupTabs((slug) => `#${slug}`)} />
      <div className={s.wrap}>
        {groups.map(({ group, rows: list }) => (
          <IndiaSection key={group.slug} id={group.slug} title={names.group(group)}>
            <RowList rows={list.map(topicRow)} />
            {group.slug === "know-india" && (
              <>
                <h3 className={s.h3}>{t("symbols")}</h3>
                <div className={`${s.card} ${s.pad}`}>
                  <dl className={s.pairs}>
                    {SYMBOLS.map((k) => (
                      <div key={k}>
                        <dt>{t(`symbol.${k}.label`)}</dt>
                        <dd>{t(`symbol.${k}.value`)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <p className={s.small}>
                  {t.rich("symbolsSource", { a: (chunks) => <a className={s.link} href={SYMBOLS_URL} target="_blank" rel="noopener noreferrer">{chunks}</a> })}
                </p>
                <a className={`${s.link} ${s.action}`} href={PREAMBLE_URL} target="_blank" rel="noopener noreferrer">{t("preamble")}</a>
              </>
            )}
          </IndiaSection>
        ))}
        <NotCollected title={t("notCollected.title", { n: empty.length })} body={t("notCollected.body")} names={empty.map(names.topic)} />
      </div>
    </main>
  );
}
