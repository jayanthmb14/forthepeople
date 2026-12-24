/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

//  State page
//
//  The question it answers: "Which districts of this state can I open,
//  and which are still coming?".
//
//  1. PageHeader: the state's name, and how many districts are live.
//  2. Live districts as link cards: name, local name, people, taluks.
//  3. The districts that are coming, as plain links.
//  4. The map and "Vote for the next district", side by side on laptops.
//  5. Supporters, then the sources.
//
//  Every count is derived from the registry (src/lib/constants/districts.ts)
//  — never typed by hand. All text comes from the "page_state" messages;
//  state names from "states", the taluk word from "subUnits". District
//  names are proper nouns and stay as stored.

export const revalidate = 3600; // ISR: hourly — the New pills depend on go-live dates (day granularity)

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getState, shownSubUnits } from "@/lib/constants/districts";
import { getStateConfig } from "@/lib/constants/state-config";
import { prisma } from "@/lib/db";
import { NUMBER_LOCALE } from "@/i18n/languages";
import { languageAlternates } from "@/i18n/seo";
import { scriptLang } from "@/lib/utils/script-lang";
import StateMapSection from "@/components/map/StateMapSection";
import StateSponsorSection from "@/components/common/StateSponsorSection";
import StateVoteList from "@/components/district/StateVoteList";
import { Card, EmptyState, ModulePage, PageHeader, Pill, Section, SourcesFooter } from "@/components/district/ui";
import styles from "./state.module.css";
import ScopedMessages from "@/i18n/ScopedMessages";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://forthepeople.in";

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
  return {
    title: t("metaTitle", { state: name }),
    description: t("metaDescription", { state: name, n: stateData.districts.length }),
    alternates: languageAlternates(`/${state}`, locale),
    openGraph: { url: `${BASE_URL}/${locale}/${state}` },
  };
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
    <main id="main-content" tabIndex={-1} className="ftp-hue-blue" style={{ background: "var(--ftp-bg)", minHeight: "calc(100vh - 56px - 32px)" }}>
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

        {/* Live districts */}
        <Section title={t("sectionLive")}>
          {live.length === 0 ? (
            <EmptyState title={t("emptyLiveTitle", { state: stateName })} body={t("emptyLiveBody")} />
          ) : (
            <ul className="ftp-grid" style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {live.map((d) => {
                const people = census.get(d.slug);
                const parts = shownSubUnits(stateSlug, d).count;
                const facts = [
                  people ? t("peopleCensus", { n: fmt(people) }) : null,
                  parts ? `${fmt(parts)} ${subUnitLabel.toLocaleLowerCase(locale)}` : null,
                ].filter(Boolean);
                return (
                  <li key={d.slug}>
                    <Card href={`/${locale}/${stateSlug}/${d.slug}`} padding={16} style={{ height: "100%" }}>
                      <h3 style={{ margin: 0, fontSize: 16, lineHeight: "24px", fontWeight: 600, color: "var(--ftp-brand)" }}>
                        {d.name} {isNew(d.slug) && <Pill tone="brand">{t("pillNew")}</Pill>}
                      </h3>
                      {d.nameLocal && d.nameLocal !== d.name && (
                        <span lang={scriptLang(d.nameLocal) ?? "und"} style={{ display: "block", fontSize: 14, lineHeight: "20px", color: "var(--ftp-text-2)" }}>{d.nameLocal}</span>
                      )}
                      {facts.length > 0 && <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: "20px" }}>{facts.join(" · ")}</p>}
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        {/* Coming districts: the page of each takes a vote for it. */}
        {coming.length > 0 && (
          <Section title={t("sectionComing")}>
            <Card padding={16}>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", columnGap: 16 }}>
                {coming.map((d) => (
                  <li key={d.slug}>
                    <Link href={`/${locale}/${stateSlug}/${d.slug}`} style={{ display: "flex", alignItems: "center", minHeight: 44, fontSize: 14, lineHeight: "20px", color: "var(--ftp-brand)" }}>
                      {d.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </Section>
        )}

        {/* Map and the vote list: side by side on laptops. */}
        <div className={coming.length > 0 ? styles.pair : undefined}>
          <Section title={t("sectionMap")}>
            <Card padding={0} style={{ overflow: "hidden" }}>
              <StateMapSection locale={locale} stateSlug={stateSlug} activeDistrictSlugs={live.map((d) => d.slug)} />
            </Card>
          </Section>

          {coming.length > 0 && (
            <div>
              <Section title={t("sectionVote")}>
                <StateVoteList
                  locale={locale}
                  stateSlug={stateSlug}
                  stateName={stateData.name}
                  lockedDistricts={coming.map((d) => ({ name: d.name, slug: d.slug }))}
                />
              </Section>
            </div>
          )}
        </div>

        {/* Supporters */}
        <div style={{ marginTop: 32 }}>
          <StateSponsorSection locale={locale} stateSlug={stateSlug} stateName={stateData.name} />
        </div>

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
  const { locale } = await props.params;
  return (
    <ScopedMessages scope="state" locale={locale}>
      <StatePageContent {...props} />
    </ScopedMessages>
  );
}
