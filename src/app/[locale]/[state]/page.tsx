/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// State page. First what most visitors come for: which districts of this state
// can I open, and how do I vote for one that is not open yet (closed list),
// with the capital, people and districts under the name. Then four numbers at a glance, the map beside all this, a sticky list of
// sections, and the state in checked facts (src/components/state/StateFacts.tsx), for all 36
// states and union territories. Supporters and one closed part with the sources.
// Every count of districts comes from the registry (src/lib/constants/districts.ts),
// which does not list every district of every state, so the text says "we list".

export const revalidate = 3600; // ISR: hourly — the New pills depend on go-live dates (day granularity)

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getState, shownSubUnits } from "@/lib/constants/districts";
import { getStateConfig } from "@/lib/constants/state-config";
import { loadCensusPopulations } from "@/lib/census-2011-db";
import { prisma } from "@/lib/db";
import { NUMBER_LOCALE } from "@/i18n/languages";
import { stateRequests, stateSupportersUrl } from "@/lib/page-queries";
import { sharePreview } from "@/lib/share-preview";
import { placeNamePair } from "@/i18n/place-name";
import { hasStateMap } from "@/lib/geo/aliases";
import StateMapSection from "@/components/map/StateMapSection";
import { DistrictsToCome, StateSupporters } from "@/components/district/overview/StateParts";
import s from "@/components/district/overview/overview.module.css";
import Link from "next/link";
import DistrictLandmark from "@/components/district/DistrictLandmark";
import PlaceHero from "@/components/district/overview/PlaceHero";
import { Card, ModulePage, Pill, Section } from "@/components/district/ui";
import SectionTabs from "@/components/common/SectionTabs";
import { StateBasics, StateFacts, StateGlance, StateNotes, stateTabs } from "@/components/state/StateFacts";
import f from "@/components/state/state.module.css";
import { getDistrictHue, hueClass } from "@/lib/design/hues";
import PageData from "@/components/providers/PageData";
import ScopedMessages from "@/i18n/ScopedMessages";

/** A district counts as New for this many days after it goes live. */
const NEW_WINDOW_DAYS = 30;

type Props = { params: Promise<{ locale: string; state: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, state } = await params;
  const stateData = getState(state);
  if (!stateData) return {};
  const [t, tStates] = await Promise.all([
    getTranslations({ locale, namespace: "page_state" }),
    getTranslations({ locale, namespace: "states" }),
  ]);
  const name = tStates.has(state) ? tStates(state) : stateData.name;
  const title = t("metaTitle", { state: name });
  const description = t("metaDescription", { state: name, n: stateData.districts.length });
  return { title, description, ...sharePreview({ locale, path: `/${state}`, title, description }) };
}

/**
 * Go-live dates of this state's live districts, from the database.
 * Returns an empty map if the database is unreachable — the page then
 * simply shows no New pills rather than failing.
 */
async function getGoLiveDates(stateSlug: string): Promise<Map<string, Date>> {
  try {
    const rows = await prisma.district.findMany({
      where: { active: true, state: { slug: stateSlug } },
      select: { slug: true, goLiveDate: true },
    });
    return new Map(rows.filter((r) => r.goLiveDate).map((r) => [r.slug, r.goLiveDate as Date]));
  } catch {
    return new Map();
  }
}

/** Census 2011 population per live district: the checked rows the district pages show too. */
async function getCensusPopulation(stateSlug: string): Promise<Map<string, number>> {
  try {
    return await loadCensusPopulations(stateSlug);
  } catch {
    return new Map();
  }
}

async function StatePageContent({ params }: Props) {
  const { locale, state: stateSlug } = await params;
  setRequestLocale(locale);
  const stateData = getState(stateSlug);
  if (!stateData) notFound();

  const [t, tStates, tSub] = await Promise.all([
    getTranslations({ locale, namespace: "page_state" }),
    getTranslations({ locale, namespace: "states" }),
    getTranslations({ locale, namespace: "subUnits" }),
  ]);
  const nf = new Intl.NumberFormat(NUMBER_LOCALE);
  const fmt = (n: number) => nf.format(n);
  const b = (c: React.ReactNode) => <strong>{c}</strong>;

  const stateName = tStates.has(stateSlug) ? tStates(stateSlug) : stateData.name;

  const live = stateData.districts.filter((d) => d.active);
  const coming = stateData.districts.filter((d) => !d.active);
  // With one district there is nothing to choose on a map.
  const hasMap = hasStateMap(stateSlug) && stateData.districts.length > 1;
  const tabs = await stateTabs(locale, stateSlug);
  const totalDistricts = stateData.districts.length;
  const subUnits = (district: string) => {
    const en = getStateConfig(stateSlug, district)?.subDistrictUnitPlural ?? "Taluks";
    return (tSub.has(en) ? tSub(en) : en).toLocaleLowerCase(locale);
  };

  // People: the sourced Census 2011 rows only, never the registry's estimates.
  const census = await getCensusPopulation(stateSlug);

  const goLive = await getGoLiveDates(stateSlug);
  // One clock read per page, when the page is written.
  const renderedAt = new Date().getTime();
  const isNew = (slug: string) => {
    const d = goLive.get(slug);
    return d ? renderedAt - d.getTime() <= NEW_WINDOW_DAYS * 86_400_000 : false;
  };

  return (
    <main id="main-content" tabIndex={-1} style={{ outline: "none" }}>
      <ModulePage className={f.top}>
        <PlaceHero
          hue="blue"
          name={stateName}
          nameLocal={stateData.nameLocal ?? undefined}
          parent={{ label: t("backIndia"), href: `/${locale}/india` }}
          description={
            live.length === 0
              ? t.rich("simpleNone", { total: totalDistricts, state: stateName, b })
              : t.rich("simpleSome", { live: live.length, total: totalDistricts, coming: coming.length, state: stateName, b })
          }
        />
        <StateBasics locale={locale} state={stateSlug} />

        <div className={s.fit}>
          <div className={hasMap ? s.pair : undefined}>
            <div>
              {live.length > 0 && (
                <Section title={t("sectionLive")}>
                  <ul className={s.open}>
                    {live.map((d) => {
                      const names = placeNamePair(d, locale);
                      const people = census.get(d.slug);
                      const parts = shownSubUnits(stateSlug, d).count;
                      return (
                        <li key={d.slug}>
                          <Link href={`/${locale}/${stateSlug}/${d.slug}`} className={`ftp-card ftp-card-link ftp-edge-top ${hueClass(getDistrictHue(d.slug))} ${s.openCard}`}>
                            <span className={s.openMark} aria-hidden><DistrictLandmark slug={d.slug} size={44} /></span>
                            <span className={s.who}>
                              <span className={s.nameLine}>
                                <span lang={names.primaryLang} className={s.name}>{names.primary}</span>
                                {names.secondary && <span lang={names.secondaryLang} className={s.openLocal}>{names.secondary}</span>}
                                {isNew(d.slug) && <Pill tone="brand">{t("pillNew")}</Pill>}
                              </span>
                              {people && <span className={s.small}>{t("peopleCensus", { n: fmt(people) })}</span>}
                              {parts && <span className={s.small}>{fmt(parts)} {subUnits(d.slug)}</span>}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </Section>
              )}
              {coming.length > 0 && (
                <details className="ftp-fold" open={live.length === 0}>
                  <summary><h2 className="ftp-title">{t("comingFold", { n: coming.length })}</h2></summary>
                  <div className={f.coming}>
                    <DistrictsToCome
                      stateSlug={stateSlug}
                      stateName={stateData.name}
                      places={coming.map((d) => {
                        const names = placeNamePair(d, locale);
                        return { slug: d.slug, nameEn: d.name, name: names.primary, lang: names.primaryLang };
                      })}
                    />
                  </div>
                </details>
              )}
              <StateGlance locale={locale} state={stateSlug} name={stateName} beside={hasMap} />
            </div>
            {hasMap && (
              <Section title={t("sectionMap")}>
                <Card padding={0} style={{ overflow: "hidden" }}>
                  <StateMapSection locale={locale} stateSlug={stateSlug} activeDistrictSlugs={live.map((d) => d.slug)} />
                </Card>
              </Section>
            )}
          </div>
        </div>

      </ModulePage>

      <SectionTabs mode="sections" label={tabs.label} items={tabs.items} />

      <ModulePage className={f.below}>
        <StateFacts locale={locale} state={stateSlug} name={stateName} holidaysHref={live[0] && `/${locale}/${stateSlug}/${live[0].slug}/holidays`} />
        <div className={s.last}>
          <StateSupporters stateSlug={stateSlug} />
        </div>
        <StateNotes locale={locale} state={stateSlug} census={census.size > 0} map={hasMap} />
      </ModulePage>
    </main>
  );
}

export default async function StatePage(props: Parameters<typeof StatePageContent>[0]) {
  const { locale, state: stateSlug } = await props.params;
  const state = getState(stateSlug);
  return (
    <ScopedMessages scope="state" locale={locale}>
      <PageData queries={state ? [stateRequests(state.name), { url: stateSupportersUrl(state.slug) }] : []}>
        <StatePageContent {...props} />
      </PageData>
    </ScopedMessages>
  );
}
