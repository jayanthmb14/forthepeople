/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// People (census): "How many people live here, and who are they?"
//
//  Answer (the last two counts) → three key figures → who can read (ring and
//  bars), women and men (one bar) → how many live here now (our labelled
//  estimate, or why there is none) and why the count is so old → more from the census: one card of
//  plain facts and one per list, six first → how many are poor → notes.
//  Everything is from one census, so its year is said in the header and not
//  again on each card. A list without figures is not drawn; one line names
//  what is missing. Religion is A to Z, never ranked.
//  Which lists: src/components/demographics/census-lists.ts. Words:
//  page_population (en, hi, kn). Language names stay as published.
"use client";

import { use } from "react";
import { useTranslations } from "next-intl";
import { Baby, BookOpen, BriefcaseBusiness, Building2, CakeSlice, Clock, GraduationCap, HeartHandshake, House, Languages, Luggage, Map as MapIcon, MapPinned, Scale, Signpost, Trees, Users, UsersRound, type LucideIcon } from "lucide-react";
import { usePopulation, usePopulationProfile } from "@/hooks/useRealtimeData";
import { Card, EmptyState, ErrorBlock, LoadingShell, ModulePage, PageHeader, PictureCard, Section, SourcePill, StatStrip, StatTile, useShowAll } from "@/components/district/ui";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import { Beside, Facts, ShareBar } from "@/components/district/pictures";
import { CompareBars, Pictogram, Ring } from "@/components/district/visuals";
import { GlyphBarList } from "@/components/graphics";
import PopulationNow from "@/components/district/PopulationNow";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import ModuleNews from "@/components/district/ModuleNews";
import DemographicDisclaimer from "@/components/demographics/DemographicDisclaimer";
import { censusLists, missingLists, type CensusList } from "@/components/demographics/census-lists";
import { useBigCount } from "@/components/demographics/useBigCount";
import { useCensusCompare } from "@/components/demographics/useCensusCompare";
import { useClientNow } from "@/hooks/useClientNow";
import { NEXT_CENSUS_SOURCES, nextCensusPlan } from "@/lib/population-projection";
import { useDistrictName, useFormat, useModuleText, usePlaceText } from "@/i18n/client";
import { CENSUS_COMPARE_SOURCE, compareCensus2011, type CensusMeasure } from "@/lib/census-compare";

/** A history row counts as a Census figure only when its source says so. */
const CENSUS_SOURCE = /^census of india/i;

/** A small line picture for each census list. */
const LIST_ICON: Record<CensusList["key"], LucideIcon> = {
  literacy: BookOpen, age: CakeSlice, education: GraduationCap, employment: BriefcaseBusiness, amenities: House,
  language: Languages, origins: Luggage, reasons: Signpost, religion: HeartHandshake, caste: UsersRound,
};

type PoorIndex = { mpiHeadcount?: number; mpiIntensity?: number; mpi?: number; districtRankInState?: number; totalDistrictsInState?: number; source?: string };

function PopulationPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_population");
  const tNo = useTranslations("noData");
  const tc = useTranslations("page_census");
  const compare = useCensusCompare(state);
  const f = useFormat();
  const big = useBigCount();
  const now = useClientNow();
  const place = usePlaceText();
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

  // Round numbers to read ("About 18 lakh"); the exact count stands in "People and homes".
  const change = headline && before ? headline.value - before.value : 0;
  const answer = headline
    ? before && change !== 0
      ? t("answerTwo", {
          name: districtName,
          pop: big(headline.value),
          year,
          first: String(before.year),
          diff: big(Math.abs(change)),
          dir: change < 0 ? "less" : change / before.value < 0.03 ? "hardly" : "more",
        })
      : t("answerPop", { name: districtName, pop: big(headline.value), year })
    : undefined;
  const censusAge = headline ? Math.floor((now - Date.UTC(headline.year, 2, 1)) / (365.25 * 86_400_000)) : 0;
  const plan = nextCensusPlan(state);

  /** "Aged 7 and over, below Karnataka (75.4%) and India (73.0%)": only a Census 2011 figure is compared. */
  const versus = (measure: CensusMeasure, value: number | null | undefined, unit: string | null) =>
    [unit, profile?.dataset === "Census 2011" ? compare(measure, value) : null].filter(Boolean).join(", ");

  const men = profile?.malePopulation ?? 0;
  const women = profile?.femalePopulation ?? 0;
  const facts = [
    { icon: Users, label: t("exactCount"), value: count(headline?.value) },
    { icon: Baby, label: t("statChildSexRatio", { thousand }), value: profile?.childSexRatio ? t("childRatioValue", { v: f.number(profile.childSexRatio) }) : null },
    { icon: Building2, label: t("towns"), value: count(profile?.urbanPopulation) },
    { icon: Trees, label: t("villages"), value: count(profile?.ruralPopulation) },
    { icon: House, label: t("households"), value: count(profile?.households) },
    { icon: Users, label: t("avgHousehold"), value: profile?.avgHouseholdSize ? f.number(profile.avgHouseholdSize, oneDigit) : null },
    { icon: CakeSlice, label: t("medianAge"), value: profile?.medianAge ? t("medianAgeValue", { v: f.number(profile.medianAge, { maximumFractionDigits: 1 }) }) : null },
    { icon: MapIcon, label: t("areaLabel"), value: profile?.areaSqKm ? t("areaValue", { v: f.number(profile.areaSqKm) }) : null },
  ].filter((r) => r.value);


  // Literacy by sex stands in the picture above; the other lists follow as cards.
  const allLists = censusLists(profile);
  const readBySex = allLists.find((l) => l.key === "literacy")?.rows ?? [];
  const lists = allLists.filter((l) => l.key !== "literacy");
  // Not "missing" when its main figure stands above (the reading ring).
  const missing = profile ? missingLists(allLists).filter((k) => k !== "literacy" || !profile.literacyTotal).map((k) => t(`short.${k}`)) : [];
  const allCards: ("facts" | CensusList)[] = facts.length > 0 ? ["facts", ...lists] : lists;
  const cards = useShowAll(allCards, 6, t("showAllLists", { n: f.number(allCards.length) }));

  const rowName: Partial<Record<CensusList["key"], (key: string) => string>> = {
    age: (k) => t("ageRow", { band: t(`ageBands.${k}`) }),
    religion: (k) => t(`religions.${k}`),
  };
  const nameOf = (list: CensusList, key: string) => rowName[list.key]?.(key) ?? t(`${list.key}.${key}`);

  // Beside the ring: women and men, then the state and India as on the same census.
  const peers = profile?.dataset === "Census 2011" ? compareCensus2011("literacy", state, profile.literacyTotal).flatMap((g) => g.peers) : [];
  const readBars = [
    ...readBySex.map((r) => ({ label: t(r.key === "men" ? "male" : "female"), value: r.value, text: pct(r.value), light: r.key === "men" })),
    ...peers
      .sort((a, b) => Number(a.place === "india") - Number(b.place === "india"))
      .map((p) => ({ label: p.place === "india" ? tc("india") : place.state(p.place), value: p.value, text: pct(p.value), light: true })),
  ];

  const poor = (profile?.economicClass ?? null) as PoorIndex | null;
  const poorShare = typeof poor?.mpiHeadcount === "number" ? poor.mpiHeadcount : null;
  // The index itself means little to a reader: it goes to the notes.
  const poorNote = [
    typeof poor?.mpi === "number" ? t("mpiValue", { v: f.number(poor.mpi, { minimumFractionDigits: 3, maximumFractionDigits: 3 }) }) : null,
    typeof poor?.mpiIntensity === "number" ? t("mpiIntensity", { v: pct(poor.mpiIntensity) }) : null,
    poorShare !== null ? t("mpiHeadcount", { v: pct(poorShare) }) : null,
  ].filter(Boolean);

  return (
    <ModulePage>
      <PageHeader
        title={t("title")}
        description={answer}
        backHref={`/${locale}/${state}/${district}`}
        source={hasAnyData ? { label: t("censusOffice"), href: profile?.sourceUrl ?? "https://censusindia.gov.in" } : undefined}
      >
        {headline && now > 0 && (
          <span className="ftp-fact" data-tone="late">
            <Clock size={14} aria-hidden />
            <span>{t("countAge", { year, n: censusAge })}</span>
          </span>
        )}
      </PageHeader>

      {isLoading && <LoadingShell rows={6} />}
      {!isLoading && failed && !hasAnyData && <ErrorBlock />}
      {!isLoading && !failed && !hasAnyData && <EmptyState title={tNo("population.title")} body={tNo("population.body", { district: districtName })} />}

      {!isLoading && hasAnyData && (
        <>
          {profile && (
            <StatStrip>
              <StatTile icon={Scale} label={t("statSexRatio")} value={count(profile.sexRatio) ?? ""} sub={versus("sexRatio", profile.sexRatio, null)} />
              <StatTile icon={Building2} label={t("statUrban")} value={profile.urbanPct ? f.number(profile.urbanPct, { maximumFractionDigits: 1 }) : ""} unit="%" sub={t(profile.urbanPct && profile.urbanPct >= 99.95 ? "statUrbanAll" : "statUrbanSub")} />
              <StatTile icon={MapPinned} label={t("statDensity")} value={count(profile.density) ?? ""} sub={t("statDensitySub")} />
            </StatStrip>
          )}

          <div className="ftp-picture-row" style={{ marginTop: 16 }}>
            {profile && (Boolean(profile.literacyTotal) || readBySex.length > 0) && (
              <PictureCard icon={BookOpen} title={t("readTitle")}>
                {profile.literacyTotal ? (
                  <Beside picture={<Ring pct={profile.literacyTotal} text={`${f.number(profile.literacyTotal, oneDigit)}%`} label={<span className="sr-only">{t("statLiteracy")}</span>} />}>
                    <p className="ftp-body" style={{ marginBottom: readBars.length > 0 ? 12 : 0 }}>{t("statLiteracySub")}</p>
                    <CompareBars label={t("lists.literacy.title")} max={100} rows={readBars} />
                  </Beside>
                ) : (
                  <>
                    <p className="ftp-body" style={{ marginBottom: 12 }}>{t("statLiteracySub")}</p>
                    <CompareBars label={t("lists.literacy.title")} max={100} rows={readBars} />
                  </>
                )}
              </PictureCard>
            )}
            {men > 0 && women > 0 && (
              <PictureCard icon={UsersRound} title={t("sexTitle")}>
                <ShareBar
                  label={t("sexTitle")}
                  parts={[
                    { key: "women", label: t("womenCount"), value: women, text: f.number(women), tone: "main" },
                    { key: "men", label: t("menCount"), value: men, text: f.number(men), tone: "light" },
                  ]}
                />
              </PictureCard>
            )}
          </div>

          {headline && (
            <Section title={t("sinceTitle")}>
              <PopulationNow districtName={districtName} stateSlug={state} census={headline} census2001={counts.find((c) => c.year === 2001)?.value ?? null} />
              <TopicWhy
                locale={locale}
                state={state}
                district={district}
                why={{
                  q: t("why.q"),
                  a: (
                    <>
                      {t("why.a", { year })} {plan === "advanced" ? t("now.nextAdvanced", { state: place.state(state) }) : t("now.nextFeb")}
                      <span style={{ display: "flex", flexWrap: "wrap", columnGap: 16, marginTop: 4 }}>
                        {NEXT_CENSUS_SOURCES[plan].map((x) => <a key={x.href} href={x.href} target="_blank" rel="noopener noreferrer" className="ftp-link">{x.label}</a>)}
                      </span>
                    </>
                  ),
                }}
              />
            </Section>
          )}

          {cards.rows.length > 0 && (
            <Section title={t("moreTitle", { year })}>
              {/* Two columns that fill from the top, so cards of different height leave no holes. */}
              <div style={{ columns: "2 400px", columnGap: 12 }}>
                {cards.rows.map((card) => (
                  <PictureCard
                    key={card === "facts" ? card : card.key}
                    icon={card === "facts" ? House : LIST_ICON[card.key]}
                    title={card === "facts" ? t("peopleTitle") : t(`lists.${card.key}.title`)}
                    style={{ breakInside: "avoid", marginBottom: 12 }}
                  >
                    {card === "facts" ? (
                      <Facts label={t("peopleTitle")} rows={facts} />
                    ) : (
                      <>
                        <p className="ftp-label" style={{ marginBottom: 12, fontWeight: 400 }}>{t(`lists.${card.key}.note`)}</p>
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
                      </>
                    )}
                  </PictureCard>
                ))}
                {/* Under the shorter column. */}
                {missing.length > 0 && (
                  <p className="ftp-body" style={{ breakInside: "avoid", color: "var(--ftp-text-2)" }}>
                    {t("missingLine", { list: new Intl.ListFormat(f.intl, { style: "long", type: "conjunction" }).format(missing) })}
                  </p>
                )}
              </div>
              {cards.button}
            </Section>
          )}

          {poorShare !== null && (
            <Section title={t("mpiTitle")}>
              <Card>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 20 }}>
                  <Pictogram total={100} filled={poorShare} />
                  <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                  <p className="ftp-body">
                    <strong>{t("poorShare", { n: Math.round(poorShare), name: districtName })}</strong>
                    {poor?.districtRankInState && poor.totalDistrictsInState && <> {t("poorRank", { n: f.number(poor.districtRankInState), total: f.number(poor.totalDistrictsInState), state: place.state(state) })}</>}
                  </p>
                  <p className="ftp-body" style={{ marginTop: 8 }}>{t("poorMeaning")}</p>
                  {poor?.source && <p className="ftp-label" style={{ marginTop: 12, fontWeight: 400 }}>{t("mpiSource", { source: poor.source })}</p>}
                  </div>
                </div>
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
                {poorNote.length > 0 && <p>{t("mpiNote")}: {poorNote.join(" · ")}</p>}
                </>
              )
            }
          />
          <AIInsightCard module="population" district={district} />
        </>
      )}

      <TopicNext locale={locale} state={state} district={district} topic="population" />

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
