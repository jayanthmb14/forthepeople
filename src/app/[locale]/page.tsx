/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Home: what the site is in one sentence, search or location, the live
// districts with the map, Explore India, how we check, support. The header and
// the footer come from [locale]/layout.tsx.
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ModulePage, PrimaryButton, Section } from "@/components/district/ui";
import HomeFind from "@/components/home/HomeFind";
import IndiaGlance from "@/components/home/IndiaGlance";
import LiveDistricts from "@/components/home/LiveDistricts";
import { loadDataPointCount, loadIndiaFigures, loadMapStats, platformStats } from "@/components/home/home-data";
import SiteHeader from "@/components/site/SiteHeader";
import siteStyles from "@/components/site/site.module.css";
import PageData from "@/components/providers/PageData";
import NationalSupporters from "@/components/support/NationalSupporters";
import { formatDate } from "@/i18n/format-date";
import { intlLocale, NUMBER_LOCALE } from "@/i18n/languages";
import { placeName } from "@/i18n/place-name";
import ScopedMessages from "@/i18n/ScopedMessages";
import { getDistrict } from "@/lib/constants/districts";
import { prisma } from "@/lib/db";
import { topSupportersUrl } from "@/lib/page-queries";
import { sharePreview } from "@/lib/share-preview";

// Rebuilt at most once an hour.
export const revalidate = 3600;

const CHECKS = ["collect", "check", "compare", "show"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const [ts, ti] = await Promise.all([getTranslations({ locale, namespace: "site" }), getTranslations({ locale, namespace: "intro" })]);
  const title = `${ts("name")} — ${ts("tagline")}`;
  const description = ti("sub");
  return { title: { absolute: title }, description, ...sharePreview({ locale, path: "", title, description }) };
}

async function HomePageContent({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  // Static rendering with translations: the page names its locale.
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "page_home" });
  const td = await getTranslations({ locale, namespace: "disclaimer" });

  const [rows, figures] = await Promise.all([
    prisma.district.findMany({
      where: { active: true },
      select: { id: true, population: true, slug: true, name: true, nameLocal: true, state: { select: { slug: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    loadIndiaFigures(),
  ]);
  const [mapStats, dataPoints] = await Promise.all([
    loadMapStats(rows.map((d) => ({ id: d.id, slug: d.slug, stateSlug: d.state.slug, population: d.population }))),
    loadDataPointCount(),
  ]);
  const stats = platformStats(mapStats, dataPoints, rows);
  const districts = rows.map((d) => ({ slug: d.slug, name: d.name, nameLocal: d.nameLocal, stateSlug: d.state.slug, stateName: d.state.name }));

  // "Check this data" example: the live district with the newest data.
  const newest = (d: { stateSlug: string; slug: string }) => mapStats[`${d.stateSlug}/${d.slug}`]?.newest ?? "";
  const example = [...districts].sort((a, b) => newest(b).localeCompare(newest(a)) || a.name.localeCompare(b.name))[0];
  const exampleReg = example ? getDistrict(example.stateSlug, example.slug) : undefined;

  const facts = [
    t("stats.districts", { districts: stats.activeDistricts }),
    stats.dataPoints !== null && t("stats.records", { n: stats.dataPoints.toLocaleString(NUMBER_LOCALE) }),
    stats.lastUpdate &&
      t("stats.newest", { date: formatDate(stats.lastUpdate, intlLocale(locale), { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) }),
  ].filter(Boolean);

  return (
    <main id="main-content" tabIndex={-1}>
      <ModulePage>
        <SiteHeader
          title={t("hero.headline")}
          description={t("hero.sub")}
          meta={
            <>
              {td("short")}
              <br />
              <span data-tour="home-stats">{facts.join(" · ")}</span>
            </>
          }
        />
        <HomeFind />

        <Section id="live-districts" title={t("live.title")}>
          <LiveDistricts locale={locale} districts={districts} stats={mapStats} />
        </Section>

        <Section id="explore-india" title={t("india.title")}>
          <IndiaGlance locale={locale} figures={figures} />
        </Section>

        <Section id="how-we-check" title={t("checks.title")}>
          <ol className={siteStyles.steps}>
            {CHECKS.map((key) => (
              <li key={key}>
                <strong>{t(`checks.${key}Title`)}:</strong> {t(`checks.${key}Body`)}
              </li>
            ))}
          </ol>
          {example && (
            <p className={siteStyles.prose} style={{ margin: "12px 0 0" }}>
              <Link href={`/${locale}/${example.stateSlug}/${example.slug}#verify`} className={siteStyles.link}>
                {t("checks.link", { name: exampleReg ? placeName(exampleReg, locale) : example.name })}
              </Link>
            </p>
          )}
        </Section>

        <Section id="support" title={t("support.title")}>
          <div data-tour="support">
            <p className={siteStyles.prose} style={{ margin: 0 }}>{t("support.body")}</p>
            <div className="ftp-page-actions">
              <PrimaryButton href={`/${locale}/support`}>{t("support.cta")}</PrimaryButton>
              <Link href={`/${locale}/contributors`} className={siteStyles.link} style={{ marginInlineStart: 8 }}>{t("support.all")}</Link>
            </div>
            <PageData queries={[{ url: topSupportersUrl }]}>
              <NationalSupporters />
            </PageData>
          </div>
        </Section>
      </ModulePage>
    </main>
  );
}

export default async function HomePage(props: Parameters<typeof HomePageContent>[0]) {
  const { locale } = await props.params;
  return (
    <ScopedMessages scope="home" locale={locale}>
      <HomePageContent {...props} />
    </ScopedMessages>
  );
}
