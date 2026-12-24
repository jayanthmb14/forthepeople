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
import { ModulePage, PrimaryButton, Section, ToolbarButton } from "@/components/district/ui";
import SectionTabs from "@/components/common/SectionTabs";
import PlainList from "@/components/site/PlainList";
import SiteHeader from "@/components/site/SiteHeader";
import styles from "@/components/site/site.module.css";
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

/** The sections of the page, in order: id → heading. */
const SECTIONS = { where: "whereTitle", principles: "pillarsTitle", sources: "sourcesTitle", builder: "builderTitle", disclaimer: "disclaimerTitle" };
const PRINCIPLES = ["data", "time", "lang", "free", "rti"];

export default async function AboutPage({ params }: Props) {
  const locale = (await params).locale ?? "en";
  setRequestLocale(locale);
  const [t, tStates] = await Promise.all([
    getTranslations({ locale, namespace: "page_about" }),
    getTranslations({ locale, namespace: "states" }),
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
      <SectionTabs mode="sections" label={t("title")} items={Object.entries(SECTIONS).map(([id, title]) => ({ key: id, href: `#${id}`, label: t(title) }))} />
      <ModulePage>
        <SiteHeader title={t("title")} description={t("description")} />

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
                <span className={styles.links}>
                  {st.districts.map((x) => (
                    <Link key={x.slug} href={`/${locale}/${st.slug}/${x.slug}`} className="ftp-link">
                      {placeName(x, locale)}
                    </Link>
                  ))}
                </span>
              ),
            }))}
          />
        </Section>

        <Section id="principles" title={t("pillarsTitle")}>
          <PlainList
            rows={PRINCIPLES.map((key) => ({ key, title: t(`pillar_${key}_title`), text: t(`pillar_${key}_desc`) }))}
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
            rows={ABOUT_DATA_SOURCES.map((src) => ({ key: src.key, title: src.name, href: src.url, text: t(`src_${src.key}`) }))}
          />
        </Section>

        <Section id="builder" title={t("builderTitle")}>
          <div className={styles.prose}>
            <p>
              <strong>{t("builderName")}</strong>. {t("builderBio")}
            </p>
          </div>
        </Section>

        <Section id="disclaimer" title={t("disclaimerTitle")}>
          <div className={styles.prose}>
            <p>{t.rich("disclaimerBody", { b })}</p>
          </div>
          <div className="ftp-page-actions">
            <PrimaryButton href={`/${locale}`}>{t("ctaExplore")}</PrimaryButton>
            <ToolbarButton href={`/${locale}/contribute`}>{t("ctaContribute")}</ToolbarButton>
          </div>
        </Section>
      </ModulePage>
    </main>
  );
}
