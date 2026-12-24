/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// People (census): "How many people live here, and who are they?"
//
//  Answer (the last two counts) → four key figures → since the census (our
//  labelled estimate, the next census) → more from the census: one card of
//  plain facts and one per list, six first → the poverty index → notes.
//  Everything is from one census, so its year is said in the header and not
//  again on each card. A list without figures is not drawn; one line names
//  what is missing. Religion is A to Z, never ranked.
//  Which lists: src/components/demographics/census-lists.ts. Words:
//  page_population (en, hi, kn). Language names stay as published.
"use client";

import { use } from "react";
import { useTranslations } from "next-intl";
import { usePopulation, usePopulationProfile } from "@/hooks/useRealtimeData";
import { Card, EmptyState, ErrorBlock, LoadingShell, ModulePage, PageHeader, Section, SourcePill, StatStrip, StatTile, useShowAll } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";
import { DetailList } from "@/components/district/DetailSheet";
import { GlyphBarList } from "@/components/graphics";
import PopulationNow from "@/components/district/PopulationNow";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import ModuleNews from "@/components/district/ModuleNews";
import DemographicDisclaimer from "@/components/demographics/DemographicDisclaimer";
import { censusLists, missingLists, type CensusList } from "@/components/demographics/census-lists";
import { useCensusCompare } from "@/components/demographics/useCensusCompare";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { CENSUS_COMPARE_SOURCE, type CensusMeasure } from "@/lib/census-compare";

/** A history row counts as a Census figure only when its source says so. */
const CENSUS_SOURCE = /^census of india/i;

/** Lists of a few shares, read as plain rows; the others are bars. */
const PLAIN = new Set<CensusList["key"]>(["literacy", "religion", "caste"]);

type PoorIndex = { mpiHeadcount?: number; mpiIntensity?: number; mpi?: number; districtRankInState?: number; totalDistrictsInState?: number; source?: string };

function PopulationPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_population");
  const tNo = useTranslations("noData");
  const tc = useTranslations("page_census");
  const compare = useCensusCompare(state);
  const f = useFormat();
  const districtName = useDistrictName(state, district);
  const profileQ = usePopulationProfile(district, state);
  const historyQ = usePopulation(district, state);
  const profile = profileQ.data?.data ?? null;
  const history = historyQ.data?.data ?? [];

  const isLoading = profileQ.isLoading || historyQ.isLoading;
  const hasAnyData = Boolean(profile) || history.length > 0;
  const failed = Boolean(profileQ.error || historyQ.error);

  const pct = (n: number) => f.number(n / 100, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 2 });
  const oneDigit = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
  const count = (n: number | null | undefined) => (n ? f.number(n) : null);

  // Census counts only, oldest first; never an estimate.
  const counts = [...new Map(history.filter((h) => CENSUS_SOURCE.test(h.source ?? "") && h.population > 0).map((h) => [h.year, h.population])).entries()]
    .map(([year, value]) => ({ year, value }))
    .sort((a, b) => a.year - b.year);
  const headline = profile?.totalPopulation ? { year: profile.year, value: profile.totalPopulation } : (counts.at(-1) ?? null);
  const before = headline ? counts.filter((c) => c.year < headline.year).at(-1) : undefined;
  const year = String(headline?.year ?? profile?.year ?? 2011);
  const thousand = f.number(1000);

  const answer = headline
    ? before
      ? t("answerTwo", { name: districtName, pop: f.number(headline.value), year, first: String(before.year), from: f.number(before.value) })
      : t("answerPop", { name: districtName, pop: f.number(headline.value), year })
    : undefined;

  /** "Aged 7 and over, below Karnataka (75.4%) and India (73.0%)": only a Census 2011 figure is compared. */
  const versus = (measure: CensusMeasure, value: number | null | undefined, unit: string) =>
    [unit, profile?.dataset === "Census 2011" ? compare(measure, value) : null].filter(Boolean).join(", ");

  const facts = [
    { label: t("menCount"), value: count(profile?.malePopulation) },
    { label: t("womenCount"), value: count(profile?.femalePopulation) },
    { label: t("statChildSexRatio"), value: profile?.childSexRatio ? t("childRatioValue", { v: f.number(profile.childSexRatio), thousand }) : null },
    { label: t("towns"), value: count(profile?.urbanPopulation) },
    { label: t("villages"), value: count(profile?.ruralPopulation) },
    { label: t("households"), value: count(profile?.households) },
    { label: t("avgHousehold"), value: profile?.avgHouseholdSize ? f.number(profile.avgHouseholdSize, oneDigit) : null },
    { label: t("medianAge"), value: profile?.medianAge ? t("medianAgeValue", { v: f.number(profile.medianAge, { maximumFractionDigits: 1 }) }) : null },
    { label: t("areaLabel"), value: profile?.areaSqKm ? t("areaValue", { v: f.number(profile.areaSqKm) }) : null },
  ].filter((r) => r.value);

  // An area alone is not worth a card: it goes with the density.
  const areaAlone = facts.length === 1 && Boolean(profile?.areaSqKm && profile.density);

  const lists = censusLists(profile);
  const missing = profile ? missingLists(lists).map((k) => t(`short.${k}`)) : [];
  const allCards: ("facts" | CensusList)[] = facts.length > 0 && !areaAlone ? ["facts", ...lists] : lists;
  const cards = useShowAll(allCards, 6, t("showAllLists", { n: f.number(allCards.length) }));

  const rowName: Partial<Record<CensusList["key"], (key: string) => string>> = {
    literacy: (k) => t(k === "men" ? "male" : "female"),
    age: (k) => t("ageRow", { band: t(`ageBands.${k}`) }),
    religion: (k) => t(`religions.${k}`),
  };
  const nameOf = (list: CensusList, key: string) => rowName[list.key]?.(key) ?? t(`${list.key}.${key}`);

  const poor = (profile?.economicClass ?? null) as PoorIndex | null;
  const poorRows = [
    { label: t("mpiHeadcount"), value: typeof poor?.mpiHeadcount === "number" ? pct(poor.mpiHeadcount) : null },
    { label: t("mpiIntensity"), value: typeof poor?.mpiIntensity === "number" ? pct(poor.mpiIntensity) : null },
    { label: t("mpiValue"), value: typeof poor?.mpi === "number" ? f.number(poor.mpi, { minimumFractionDigits: 3, maximumFractionDigits: 3 }) : null },
    {
      label: t("mpiRank"),
      value: poor?.districtRankInState && poor.totalDistrictsInState ? t("mpiRankValue", { n: f.number(poor.districtRankInState), total: f.number(poor.totalDistrictsInState) }) : null,
    },
  ].filter((r) => r.value);

  return (
    <ModulePage>
      <PageHeader
        title={t("title")}
        description={answer}
        backHref={`/${locale}/${state}/${district}`}
        source={hasAnyData ? { label: t("censusYear", { year }), href: profile?.sourceUrl ?? "https://censusindia.gov.in" } : undefined}
      />

      {isLoading && <LoadingShell rows={6} />}
      {!isLoading && failed && !hasAnyData && <ErrorBlock />}
      {!isLoading && !failed && !hasAnyData && <EmptyState title={tNo("population.title")} body={tNo("population.body", { district: districtName })} />}

      {!isLoading && hasAnyData && (
        <>
          {profile && (
            <StatStrip>
              <StatTile label={t("statLiteracy")} value={profile.literacyTotal ? f.number(profile.literacyTotal, oneDigit) : ""} unit="%" sub={versus("literacy", profile.literacyTotal, t("statLiteracySub"))} />
              <StatTile label={t("statSexRatio")} value={count(profile.sexRatio) ?? ""} sub={versus("sexRatio", profile.sexRatio, t("statSexRatioSub"))} />
              <StatTile label={t("statUrban")} value={profile.urbanPct ? f.number(profile.urbanPct, { maximumFractionDigits: 1 }) : ""} unit="%" sub={t("statUrbanSub")} />
              <StatTile label={t("statDensity")} value={count(profile.density) ?? ""} sub={[t("statDensitySub"), areaAlone && profile.areaSqKm ? t("areaValue", { v: f.number(profile.areaSqKm) }) : null].filter(Boolean).join(" · ")} />
            </StatStrip>
          )}

          {headline && (
            <Section title={t("sinceTitle")}>
              <PopulationNow districtName={districtName} stateSlug={state} census={headline} census2001={counts.find((c) => c.year === 2001)?.value ?? null} />
            </Section>
          )}

          {cards.rows.length > 0 && (
            <Section title={t("moreTitle", { year })}>
              {/* Two columns that fill from the top, so cards of different height leave no holes. */}
              <div style={{ columns: "2 400px", columnGap: 12 }}>
                {cards.rows.map((card) => (
                  <Card key={card === "facts" ? card : card.key} style={{ breakInside: "avoid", marginBottom: 12 }}>
                    <h3 className="ftp-title">{card === "facts" ? t("peopleTitle") : t(`lists.${card.key}.title`)}</h3>
                    {card !== "facts" && <p className="ftp-label" style={{ fontWeight: 400 }}>{t(`lists.${card.key}.note`)}</p>}
                    <div style={{ marginTop: 12 }}>
                      {card === "facts" ? (
                        <DetailList rows={facts} />
                      ) : PLAIN.has(card.key) ? (
                        <DetailList rows={card.rows.map((r) => ({ label: r.key ? nameOf(card, r.key) : r.name, value: pct(r.value) }))} />
                      ) : (
                        <GlyphBarList
                          dense
                          outOf={card.counts ? undefined : 100}
                          rows={card.rows.map((r) => ({
                            key: r.key ?? r.name ?? "",
                            label: r.key ? nameOf(card, r.key) : r.name,
                            labelLang: r.key ? undefined : "en",
                            value: r.value,
                            display: card.counts ? f.number(r.value) : pct(r.value),
                          }))}
                        />
                      )}
                    </div>
                  </Card>
                ))}
              </div>
              {cards.button}
              {missing.length > 0 && (
                <p className="ftp-body ftp-prose" style={{ marginTop: 12, color: "var(--ftp-text-2)" }}>
                  {t("missingLine", { list: new Intl.ListFormat(f.intl, { style: "long", type: "conjunction" }).format(missing) })}
                </p>
              )}
            </Section>
          )}

          {poorRows.length > 0 && (
            <Section title={t("mpiTitle")}>
              <Card>
                <DetailList rows={poorRows} />
                {poor?.source && <p className="ftp-label" style={{ marginTop: 12, fontWeight: 400 }}>{t("mpiSource", { source: poor.source })}</p>}
              </Card>
            </Section>
          )}

          <DemographicDisclaimer
            source={
              profile && (
                <>
                <p>
                  <SourcePill label={profile.sourceName} href={profile.sourceUrl ?? undefined} />
                  {profile.sourceLicense && <> · {t("source.licence", { licence: profile.sourceLicense })}</>}
                  {" · "}
                  {t("source.retrieved", { date: f.date(profile.retrievedAt, { day: "numeric", month: "short", year: "numeric" }) })}
                  {profile.boundaryVintage === "Census_2011" && <> · {t("source.borders")}</>}
                </p>
                {profile.dataset === "Census 2011" && (
                  <p>
                    {tc("source")}: <SourcePill label={t("statLiteracy")} href={CENSUS_COMPARE_SOURCE.literacy} />
                    {" · "}
                    <SourcePill label={t("statSexRatio")} href={CENSUS_COMPARE_SOURCE.sexRatio} />
                  </p>
                )}
                </>
              )
            }
          />
          <AIInsightCard module="population" district={district} />
        </>
      )}

      <ModuleNews district={district} state={state} locale={locale} module="population" />
      <PageActions locale={locale} district={district} moduleSlug="population" shareText={answer} />
    </ModulePage>
  );
}

export default function PopulationPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("population")}>
      <PopulationPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
