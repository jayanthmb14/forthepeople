/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * /[locale]/india: India's card, five figures, every state, then ten groups of topics as
 * cards (docs/DESIGN-SYSTEM.md v7). One figure per topic, no figure twice, and
 * topics without figures only as names at the end (src/lib/india/topics.ts).
 */

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenText, ChartColumn, IndianRupee, Landmark, Languages, Map, MapPinned, Users, Zap, type LucideIcon } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SectionTabs from "@/components/common/SectionTabs";
import DistrictLandmark from "@/components/district/DistrictLandmark";
import { sourceText, whenText } from "@/components/india/figure-text";
import { fmtDate, fmtDecimal } from "@/components/india/format";
import { INDIA_NS } from "@/components/india/i18n";
import { GROUP_ICON, PART_HUE, SYMBOL_ICON } from "@/components/india/icons";
import s from "@/components/india/india.module.css";
import { indiaPage } from "@/components/india/page-text";
import { Chip, FactChip, IndiaSection, KeyFigures, MixStrip, NotCollected, PictureCardLink, PillLinks, TopicCards, TwoHouses, YearColumns, YearLine, type KeyFigure } from "@/components/india/parts";
import PhoneMore from "@/components/india/PhoneMore";
import type { Hue } from "@/lib/design/hues";
import { INDIA_STATES } from "@/lib/constants/districts";
import { sharePreview } from "@/lib/share-preview";
import { CONSTITUTION_STEPS } from "@/lib/india/constitution";
import { getSeries } from "@/lib/india/indicators";
import { INDIA_MODULES } from "@/lib/india/india-modules";
import { getModulesForSuperCategory, INDIA_SUPER_CATEGORIES } from "@/lib/india/india-super-categories";
import { figuresOf, listTopics, mixRest, newestFigures, topicFigures, yearOf, type Figure } from "@/lib/india/topics";

export const revalidate = 3600; // 1 hour

/** Cards of a group on a phone before "Show all"; one more is not worth a button. */
const PHONE_CARDS = 3;
const SYMBOLS = ["capital", "currency", "animal", "bird", "flower", "tree"] as const;
const SYMBOLS_URL = "https://www.indianembassyzagreb.gov.in/page/national-symbols/";
const PREAMBLE_URL = "https://www.constitutionofindia.net/articles/preamble/";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: INDIA_NS });
  const title = t("meta.title");
  const description = t("meta.description");
  return { title, description, ...sharePreview({ locale, path: "/india", title, description }) };
}

export default async function IndiaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [{ t, tm, rows, names, text, topicCard, groupTabs }, tStates, tigers] = await Promise.all([indiaPage(locale), getTranslations({ locale, namespace: "states" }), getSeries("wildlife-tigers")]);
  const everyState = INDIA_STATES.map(({ slug }) => ({ href: `/${locale}/${slug}`, name: tStates(slug) })).sort((a, b) => a.name.localeCompare(b.name, locale));

  // The five figures at the top, each with its icon and its colour.
  const find = (slug: string, key: string) => figuresOf(rows[slug] ?? []).find((r) => r.metricKey === key);
  const states = find("national-snapshot", "states_count");
  const uts = find("national-snapshot", "uts_count");
  const single = (row: Figure | undefined, icon: LucideIcon, hue: Hue): KeyFigure[] => {
    if (!row) return [];
    const f = text(row);
    return [{ label: f.label, labelLang: f.labelLang, value: f.value, note: `${f.when}, ${f.source}`, icon, hue, href: `/${locale}/india/${row.moduleSlug}` }];
  };
  const population = find("demographics-population", "population_total");
  const area = find("know-india-geography-physical", "area_total_million_km2");
  const gdp = find("economy-gdp", "gdp_nominal_usd_trillion");
  const languages = find("national-snapshot", "scheduled_languages");
  const top: KeyFigure[] = [
    ...single(population, Users, "blue"),
    ...single(area, Map, "green"),
    ...single(gdp, IndianRupee, "amber"),
    ...(states && uts ? [{ ...single(states, Landmark, "indigo")[0], label: t("statesAndUts"), labelLang: undefined, value: `${states.value} + ${uts.value}`, href: "#states" }] : []),
    ...single(languages, Languages, "rose"),
  ];
  const shown = [population, area, gdp, states, uts, languages].filter((r) => r !== undefined);

  // The two houses stand with their seats on the card about Parliament, so they get no card of their own here.
  const houses = ([["elections-loksabha", "loksabha_seats_total"], ["elections-rajyasabha", "rajyasabha_seats_total"]] as const).flatMap(([slug, key]) => {
    const row = find(slug, key);
    return row ? [{ slug, row, name: t("houseSeats", { house: t(`mod.${slug}`), n: row.value }) }] : [];
  });
  const [lower, upper] = houses;
  const parliament = houses.length === 2 ? { names: [lower.name, upper.name] as const, note: [text(lower.row).when, ...houses.map((h) => text(h.row).source)].join(", ") } : null;

  // Every topic at once, so a figure is used by one topic only.
  const { topics, empty } = listTopics(INDIA_MODULES, rows, shown);
  // A data topic whose figures all stand at the top of the page needs no card.
  const groups = INDIA_SUPER_CATEGORIES.map((group) => ({
    group,
    rows: getModulesForSuperCategory(group.slug, INDIA_MODULES).flatMap((m) => topics.filter((x) => x.module === m && (x.row || m.contentType !== "data") && !(parliament && houses.some((h) => h.slug === m.slug)))),
  })).filter((g) => g.rows.length > 0);

  const newest = newestFigures(rows, 1)[0];

  // Two groups have a picture beside their cards: what the power comes from, and the tiger counts.
  const { mix } = topicFigures(rows["energy-power"] ?? []);
  const share = (key: string, name: string, value: number) => ({ key, name, value, text: `${fmtDecimal(locale, value)}%`, hue: PART_HUE[key] });
  const pictures: Record<string, React.ReactNode> = {
    "natural-resources-energy": mix.length > 0 && (
      <PictureCardLink href={`/${locale}/india/energy-power`} icon={Zap} title={tm("mix.title")} note={`${whenText(locale, mix[0].row)}, ${sourceText(t, mix[0].row.source)}`}>
        <MixStrip parts={[...mix.map((m) => share(m.part, tm(`parts.${m.part}`), m.row.value)), ...(mixRest(mix) ? [share("other", tm("mix.other"), mixRest(mix))] : [])]} />
      </PictureCardLink>
    ),
    "wildlife-forests": tigers && (
      <PictureCardLink href={`/${locale}/india/wildlife-tigers`} icon={ChartColumn} title={`${tm("metric.wildlife-tigers.tiger_population_total")}: ${tm("trend.title")}`} note={tm("trend.note", { source: sourceText(t, tigers.source) })}>
        <YearColumns points={tigers.points.map((p) => ({ key: p.date, year: yearOf(p.date), value: p.value, text: fmtDecimal(locale, p.value) }))} />
      </PictureCardLink>
    ),
  };

  // The two explainers have a drawing where the others have a figure.
  const drawing: Record<string, React.ReactNode> = {
    "know-india-constitution": <YearLine years={CONSTITUTION_STEPS.map(([key, day]) => ({ year: day.slice(0, 4), text: t(`year.${key}`) }))} />,
    "know-india-parliament": parliament && <TwoHouses names={parliament.names} />,
  };

  return (
    <main id="main-content" tabIndex={-1} className={`${s.main} ${s.stacked}`}>
      <div className={s.wrap}>
        <header className={`ftp-card ${s.hero}`}>
          <div className={s.heroText}>
            <h1 className={s.heroTitle}>
              {t("name")} <span className={s.heroLocal} lang={locale === "hi" ? "en" : "hi"}>{locale === "hi" ? "India" : "भारत"}</span>
            </h1>
            <p className={s.heroLead}>{t("lead", { n: groups.reduce((n, g) => n + g.rows.length, 0) })}</p>
            <div className={s.heroFacts}>
              <Link className={`ftp-btn ftp-btn-secondary ${s.button}`} href={`/${locale}/india/updates`}>{t("log")} <ArrowRight size={16} aria-hidden /></Link>
              {newest && <FactChip>{t("newest", { date: fmtDate(locale, newest.asOf) })}</FactChip>}
              <span className={s.note}>{t("independent")}</span>
            </div>
          </div>
          <span className={s.heroMark} aria-hidden><DistrictLandmark slug="new-delhi" size={96} /></span>
        </header>
        <KeyFigures items={top} />
        <IndiaSection id="states" title={t("chooseState")} icon={MapPinned} hue="indigo">
          <PhoneMore all={tm("showAll", { n: everyState.length })} less={tm("showLess")}>
            <PillLinks items={everyState} />
          </PhoneMore>
        </IndiaSection>
        <div className={s.gap} />
      </div>
      <SectionTabs mode="sections" label={t("groups")} items={groupTabs((slug) => `#${slug}`)} />
      <div className={s.wrap}>
        {groups.map(({ group, rows: list }) => (
          <IndiaSection key={group.slug} id={group.slug} title={names.group(group)} icon={GROUP_ICON[group.slug]} hue={group.hue}>
            {list.length > PHONE_CARDS + 1 ? (
              <PhoneMore all={tm("showAll", { n: list.length })} less={tm("showLess")}>
                <TopicCards topics={list.map(topicCard)} />
              </PhoneMore>
            ) : (
              <TopicCards topics={list.map((x) => ({ ...topicCard(x), picture: x.row ? undefined : drawing[x.module.slug], ...(parliament && x.module.slug === "know-india-parliament" && { note: parliament.note }) }))}>{pictures[group.slug]}</TopicCards>
            )}
            {group.slug === "know-india" && (
              <div className={`${s.card} ${s.pad} ${s.symbols}`}>
                <h3 className={s.h3}>{t("symbols")}</h3>
                <dl className={s.minis}>
                  {SYMBOLS.map((k) => (
                    <div key={k}>
                      <Chip icon={SYMBOL_ICON[k]} />
                      <dt>{t(`symbol.${k}.label`)}</dt>
                      <dd>{t(`symbol.${k}.value`)}</dd>
                    </div>
                  ))}
                </dl>
                <div className={s.symbolsEnd}>
                  <p className={s.note}>
                    {t.rich("symbolsSource", { a: (chunks) => <a className={s.link} href={SYMBOLS_URL} target="_blank" rel="noopener noreferrer">{chunks}</a> })}
                  </p>
                  <a className={`ftp-btn ftp-btn-secondary ${s.button}`} href={PREAMBLE_URL} target="_blank" rel="noopener noreferrer"><BookOpenText size={16} aria-hidden /> {t("preamble")}</a>
                </div>
              </div>
            )}
          </IndiaSection>
        ))}
        <NotCollected title={t("notCollected.title", { n: empty.length })} body={t("notCollected.body")} topics={empty.map((m) => ({ name: names.topic(m), emoji: m.emoji }))} />
      </div>
    </main>
  );
}
