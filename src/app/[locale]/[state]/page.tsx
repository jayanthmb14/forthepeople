/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// State page: which districts of this state can I open, and which are still to
// come? The name and one sentence, the open districts and
// those to come (each page takes a vote) beside the map, supporters and sources.
// Every count comes from the registry (src/lib/constants/districts.ts), which
// does not list every district of every state, so the text says "we list".

export const revalidate = 3600; // ISR: hourly — the New pills depend on go-live dates (day granularity)

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getState, shownSubUnits } from "@/lib/constants/districts";
import { getStateConfig } from "@/lib/constants/state-config";
import { prisma } from "@/lib/db";
import { NUMBER_LOCALE } from "@/i18n/languages";
import { stateRequests, stateSupportersUrl } from "@/lib/page-queries";
import { sharePreview } from "@/lib/share-preview";
import { placeNamePair } from "@/i18n/place-name";
import Link from "next/link";
import StateMapSection from "@/components/map/StateMapSection";
import { DistrictsToCome, StateSupporters } from "@/components/district/overview/StateParts";
import s from "@/components/district/overview/overview.module.css";
import { Card, ModulePage, PageHeader, Section, SourcesFooter } from "@/components/district/ui";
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

/**
 * Census 2011 population per live district, from the sourced
 * DemographicProfile rows. The static registry mixes census counts with
 * later estimates, so it cannot be labelled "Census 2011". Empty map when
 * the database is unreachable.
 */
async function getCensusPopulation(stateSlug: string): Promise<Map<string, number>> {
  try {
    const rows = await prisma.demographicProfile.findMany({
      where: {
        dataset: "Census 2011",
        district: { active: true, state: { slug: stateSlug } },
        totalPopulation: { not: null },
      },
      select: { totalPopulation: true, district: { select: { slug: true } } },
    });
    return new Map(
      rows
        .filter((r) => r.district && r.totalPopulation)
        .map((r) => [r.district!.slug, r.totalPopulation as number]),
    );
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
  const totalDistricts = stateData.districts.length;
  const subUnitEn = getStateConfig(stateSlug)?.subDistrictUnitPlural ?? "Taluks";
  const subUnitLabel = tSub.has(subUnitEn) ? tSub(subUnitEn) : subUnitEn;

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
      <ModulePage>
        <PageHeader
          title={stateName}
          titleLocal={stateData.nameLocal ?? undefined}
          description={
            live.length === 0
              ? t.rich("simpleNone", { total: totalDistricts, state: stateName, b })
              : t.rich("simpleSome", { live: live.length, total: totalDistricts, coming: coming.length, state: stateName, b })
          }
          backHref={`/${locale}`}
          backLabel={t("backIndia")}
        />

        <div className={s.pair}>
          <div>
            {live.length > 0 && (
              <Section title={t("sectionLive")}>
                <ul className={s.rows}>
                  {live.map((d) => {
                    const names = placeNamePair(d, locale);
                    const people = census.get(d.slug);
                    const parts = shownSubUnits(stateSlug, d).count;
                    const facts = [
                      isNew(d.slug) && t("pillNew"),
                      people && t("peopleCensus", { n: fmt(people) }),
                      parts && `${fmt(parts)} ${subUnitLabel.toLocaleLowerCase(locale)}`,
                    ].filter(Boolean);
                    return (
                      <li key={d.slug}>
                        <Link href={`/${locale}/${stateSlug}/${d.slug}`} className={s.row}>
                          <span>
                            <span className={s.value} lang={names.primaryLang}>{names.primary}</span>{" "}
                            {names.secondary && <span className={s.note} lang={names.secondaryLang}>{names.secondary}</span>}
                          </span>
                          {facts.length > 0 && <span className={s.note}>{facts.join(", ")}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </Section>
            )}
            {coming.length > 0 && (
              <Section title={t("sectionComing")}>
                <DistrictsToCome
                  stateSlug={stateSlug}
                  stateName={stateData.name}
                  places={coming.map((d) => {
                    const names = placeNamePair(d, locale);
                    return { slug: d.slug, nameEn: d.name, name: names.primary, lang: names.primaryLang };
                  })}
                />
              </Section>
            )}
          </div>
          <Section title={t("sectionMap")}>
            <Card padding={0} style={{ overflow: "hidden" }}>
              <StateMapSection locale={locale} stateSlug={stateSlug} activeDistrictSlugs={live.map((d) => d.slug)} />
            </Card>
          </Section>
        </div>

        <StateSupporters stateSlug={stateSlug} />

        <SourcesFooter
          sources={[
            { name: t("srcRegistry") },
            ...(census.size > 0 ? [{ name: t("censusOfIndia"), url: "https://censusindia.gov.in/" }] : []),
            { name: t("srcMap"), url: "https://github.com/datameet/maps" },
          ]}
        />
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
