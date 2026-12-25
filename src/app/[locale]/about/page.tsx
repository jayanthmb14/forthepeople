/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// /about — "What is this site, who made it, and can I trust it?"
// The answer in one sentence, the introduction and the mission, where we are
// live, what we stand for, the sources, who built it and the disclaimer.
// Every number comes from the registry (issue #36), never typed here.
// Text: "page_about"; state names: "states".

import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Clock, Database, FileText, Info, Languages, LockOpen, MapPin, Scale, Sprout, UserRound } from "lucide-react";
import DistrictLandmark from "@/components/district/DistrictLandmark";
import { Initials, PrimaryButton, Section, ToolbarButton } from "@/components/district/ui";
import SectionTabs from "@/components/common/SectionTabs";
import { TopicIcon } from "@/components/layout/TopicTile";
import { FuelPump, GoldCoin, RisingChart } from "@/components/home/HomeGlyphs";
import HueCards from "@/components/site/HueCards";
import HueIcon from "@/components/site/HueIcon";
import PlainList from "@/components/site/PlainList";
import SiteHeader from "@/components/site/SiteHeader";
import SitePage from "@/components/site/SitePage";
import styles from "@/components/site/site.module.css";
import { getDistrictHue, hueClass, type Hue } from "@/lib/design/hues";
import { INDIA_STATES } from "@/lib/constants/districts";
import { ABOUT_DATA_SOURCES } from "@/lib/constants/about-sources";
import { placeName } from "@/i18n/place-name";
import { getPlatformFacts } from "@/lib/platform-facts";
import { sharePreview } from "@/lib/share-preview";

const FACTS = getPlatformFacts();

type Props = { params: Promise<{ locale?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale ?? "en";
  const t = await getTranslations({ locale, namespace: "page_about" });
  const description = t("metaDescription", { live: FACTS.activeDistricts, states: FACTS.activeStates, total: FACTS.totalIndiaDistricts });
  return { title: { absolute: t("metaTitle") }, description, ...sharePreview({ locale, path: "/about", title: t("title"), description }) };
}

/** The sections of the page, in order. */
const SECTIONS: Array<{ id: string; title: string; icon: typeof Info; hue: Hue }> = [
  { id: "where", title: "whereTitle", icon: MapPin, hue: "blue" },
  { id: "principles", title: "pillarsTitle", icon: Sprout, hue: "green" },
  { id: "sources", title: "sourcesTitle", icon: Database, hue: "violet" },
  { id: "builder", title: "builderTitle", icon: UserRound, hue: "teal" },
  { id: "disclaimer", title: "disclaimerTitle", icon: Scale, hue: "amber" },
];
const PRINCIPLES: Array<{ key: string; icon: typeof Info; hue: Hue }> = [
  { key: "data", icon: Database, hue: "blue" },
  { key: "time", icon: Clock, hue: "amber" },
  { key: "lang", icon: Languages, hue: "violet" },
  { key: "free", icon: LockOpen, hue: "teal" },
  { key: "rti", icon: FileText, hue: "indigo" },
];
/** The topic each source feeds: its picture. */
const SOURCE_TOPIC: Record<string, string> = {
  agmarknet: "crops", kwrd: "water", owm: "weather", openmeteo: "weather", sachet: "alerts", njdg: "courts", jjm: "jjm",
  udise: "schools", nrega: "gram-panchayat", tenders: "tenders", eci: "elections", myscheme: "schemes", news: "news",
};
/** The sources of the prices page, which is not a topic of a district. */
const SOURCE_PICTURE: Record<string, typeof GoldCoin> = { ibja: GoldCoin, fuel: FuelPump, yahoo: RisingChart };

export default async function AboutPage({ params }: Props) {
  const locale = (await params).locale ?? "en";
  setRequestLocale(locale);
  const [t, tStates, tf] = await Promise.all([
    getTranslations({ locale, namespace: "page_about" }),
    getTranslations({ locale, namespace: "states" }),
    getTranslations({ locale, namespace: "footer2" }),
  ]);
  const b = (c: React.ReactNode) => <strong>{c}</strong>;
  const { activeDistricts: d, activeStates: s, totalIndiaDistricts: total } = FACTS;

  const live = INDIA_STATES.map((st) => ({
    slug: st.slug,
    name: tStates.has(st.slug) ? tStates(st.slug) : st.name,
    districts: st.districts.filter((x) => x.active),
  }))
    .filter((st) => st.districts.length > 0)
    .sort((x, y) => y.districts.length - x.districts.length);

  return (
    <main id="main-content" tabIndex={-1}>
      <SectionTabs mode="sections" label={t("title")} items={SECTIONS.map(({ id, title, icon: Icon, hue }) => ({ key: id, href: `#${id}`, label: t(title), icon: <Icon size={18} />, hue }))} />
      <SitePage hue="blue">
        <SiteHeader icon={Info} title={t("title")} description={t("description")} />

        <div className={styles.prose}>
          <p>{t("intro", { coverage: t("coverage", { d, s }), total })}</p>
          <p>{t("mission")}</p>
        </div>

        <Section id="where" title={t("whereTitle")}>
          <PlainList
            first={8}
            label={t("whereTitle")}
            rows={live.map((st) => ({
              key: st.slug,
              title: st.name,
              text: (
                <span className={styles.places}>
                  {st.districts.map((x) => (
                    <Link key={x.slug} href={`/${locale}/${st.slug}/${x.slug}`} className={`${styles.place} ${hueClass(getDistrictHue(x.slug))}`}>
                      <span className="ftp-icon-chip" aria-hidden>
                        <DistrictLandmark slug={x.slug} size={24} />
                      </span>
                      {placeName(x, locale)}
                    </Link>
                  ))}
                </span>
              ),
            }))}
          />
        </Section>

        <Section id="principles" title={t("pillarsTitle")}>
          <HueCards
            label={t("pillarsTitle")}
            cards={PRINCIPLES.map(({ key, icon, hue }) => ({ key, hue, media: <HueIcon icon={icon} />, title: t(`pillar_${key}_title`), text: t(`pillar_${key}_desc`) }))}
          />
        </Section>

        <Section id="sources" title={t("sourcesTitle")}>
          <div className={styles.prose} style={{ marginBottom: 12 }}>
            <p>{t.rich("sourcesBody", { b })}</p>
            <p>
              {t.rich("pledge2", { link: (c) => <Link href={`/${locale}/feedback`}>{c}</Link> })}
            </p>
          </div>
          <PlainList
            label={t("sourcesTitle")}
            rows={ABOUT_DATA_SOURCES.map((src) => {
              const Picture = SOURCE_PICTURE[src.key];
              return {
                key: src.key,
                media: Picture ? <Picture size={28} /> : <TopicIcon slug={SOURCE_TOPIC[src.key]} />,
                title: src.name,
                href: src.url,
                text: t(`src_${src.key}`),
              };
            })}
          />
        </Section>

        <Section id="builder" title={t("builderTitle")}>
          <div className={`ftp-card ${styles.panel} ${styles.person}`}>
            <Initials name={t("builderName")} />
            <div className={styles.prose}>
              <p>
                <strong>{t("builderName")}</strong>
                <br />
                {t("builderBio")}
              </p>
              <p>{tf("connect")}</p>
            </div>
          </div>
        </Section>

        <Section id="disclaimer" title={t("disclaimerTitle")}>
          <div className={`ftp-card ftp-edge-left ftp-hue-amber ${styles.panel} ${styles.person}`}>
            <HueIcon icon={Scale} size={44} />
            <div className={styles.prose}>
              <p>{t.rich("disclaimerBody", { b })}</p>
              <p>{tf("note")}</p>
              <p>{tf("article")}.</p>
            </div>
          </div>
          <div className="ftp-page-actions">
            <PrimaryButton href={`/${locale}`}>{t("ctaExplore")}</PrimaryButton>
            <ToolbarButton href={`/${locale}/contribute`}>{t("ctaContribute")}</ToolbarButton>
          </div>
        </Section>
      </SitePage>
    </main>
  );
}
