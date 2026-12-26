/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Home: what the site is in one sentence, search or location, the open
// districts with the map, everyday prices, four questions with their answers,
// the whole of India, how we check, support. The header and the footer come from
// [locale]/layout.tsx.
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Heart } from "lucide-react";
import { ModulePage, Section } from "@/components/district/ui";
import BasicPrices from "@/components/home/BasicPrices";
import CheckSteps from "@/components/home/CheckSteps";
import HomeFind from "@/components/home/HomeFind";
import IndiaGlance from "@/components/home/IndiaGlance";
import LiveDistricts from "@/components/home/LiveDistricts";
import { loadIndiaFigures, loadMapStats } from "@/components/home/home-data";
import { basicPrices } from "@/components/home/home-picks";
import { loadHomeQuestions } from "@/components/home/home-questions";
import QuestionTiles from "@/components/home/QuestionTiles";
import styles from "@/components/home/home.module.css";
import HueIcon from "@/components/site/HueIcon";
import PageData from "@/components/providers/PageData";
import NationalSupporters from "@/components/support/NationalSupporters";
import { formatDate } from "@/i18n/format-date";
import { intlLocale } from "@/i18n/languages";
import { placeName } from "@/i18n/place-name";
import ScopedMessages from "@/i18n/ScopedMessages";
import { getDistrict } from "@/lib/constants/districts";
import { prisma } from "@/lib/db";
import { fuelForPages } from "@/lib/markets/fuel-cached";
import { getPricesSnapshot } from "@/lib/markets/prices";
import { topSupportersUrl } from "@/lib/page-queries";
import { sharePreview } from "@/lib/share-preview";

// Rebuilt at most once an hour.
export const revalidate = 3600;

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
  const tp = await getTranslations({ locale, namespace: "page_overview" });

  const [rows, figures, market, fuel, questions] = await Promise.all([
    prisma.district.findMany({
      where: { active: true },
      select: { id: true, population: true, slug: true, name: true, nameLocal: true, state: { select: { slug: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    loadIndiaFigures(),
    getPricesSnapshot(),
    fuelForPages(),
    loadHomeQuestions(locale),
  ]);
  const mapStats = await loadMapStats(rows.map((d) => ({ id: d.id, slug: d.slug, stateSlug: d.state.slug, population: d.population })));
  const tagline = (slug: string) => (tp.has(`taglines.${slug}`) ? tp(`taglines.${slug}`) : null);
  const districts = rows.map((d) => ({ slug: d.slug, name: d.name, nameLocal: d.nameLocal, stateSlug: d.state.slug, stateName: d.state.name, tagline: tagline(d.slug) }));
  const newestAt = Object.values(mapStats).flatMap((x) => x.newest ?? []).sort().at(-1);
  // The census most of the counts are from, said once above the list.
  const censusYear = Object.values(mapStats).flatMap((x) => x.population?.dataset?.match(/\d{4}/)?.[0] ?? []).sort().at(-1);

  // "Check this data" example: the live district with the newest data.
  const newest = (d: { stateSlug: string; slug: string }) => mapStats[`${d.stateSlug}/${d.slug}`]?.newest ?? "";
  const example = [...districts].sort((a, b) => newest(b).localeCompare(newest(a)) || a.name.localeCompare(b.name))[0];
  const exampleReg = example ? getDistrict(example.stateSlug, example.slug) : undefined;

  return (
    <main id="main-content" tabIndex={-1}>
      <ModulePage>
        <header className={styles.hero}>
          <h1 className={styles.title}>
            {t.rich("hero.headline", {
              l: (words) => <span className={styles.titleLine}>{words}</span>,
              hl: (words) => <span className={styles.titleData}>{words}</span>,
              flag: () => <span role="img" aria-label={t("hero.flag")} className={styles.flag}>🇮🇳</span>,
            })}
          </h1>
          <p>{t("hero.sub")}</p>
          <HomeFind />
          <p className={styles.independent}>{td("short")}</p>
        </header>

        <Section
          id="live-districts"
          title={t("live.title")}
          action={
            <span className={`ftp-label ${styles.newest}`}>
              {newestAt && <span>{t("live.newest", { date: formatDate(newestAt, intlLocale(locale), { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) })}</span>}
              {censusYear && <span>{t("live.census", { year: censusYear })}</span>}
            </span>
          }
        >
          <LiveDistricts locale={locale} districts={districts} stats={mapStats} censusYear={censusYear} />
        </Section>

        <BasicPrices locale={locale} prices={basicPrices(market.series, fuel)} />
        <QuestionTiles locale={locale} questions={questions} />

        <IndiaGlance locale={locale} figures={figures} />

        <Section id="how-we-check" title={t("checks.title")}>
          <CheckSteps />
          {example && (
            <Link href={`/${locale}/${example.stateSlug}/${example.slug}#verify`} className="ftp-more">
              {t("checks.link", { name: exampleReg ? placeName(exampleReg, locale) : example.name })}
              <ArrowRight size={16} aria-hidden />
            </Link>
          )}
        </Section>

        <section id="support" data-section="" data-tour="support" aria-labelledby="support-title" className={`ftp-card ${styles.support}`}>
          <HueIcon icon={Heart} size={48} hue="rose" />
          <div>
            <h2 id="support-title" className="ftp-h2">{t("support.title")}</h2>
            <p>{t("support.body")}</p>
            <PageData queries={[{ url: topSupportersUrl }]}>
              <NationalSupporters />
            </PageData>
          </div>
          <div className={styles.supportLinks}>
            <Link href={`/${locale}/support`} className={`ftp-btn ${styles.supportButton}`}>
              <Heart size={18} aria-hidden />
              {t("support.cta")}
            </Link>
            <Link href={`/${locale}/contributors`} className="ftp-more">
              {t("support.all")}
              <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </section>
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
