/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * /[locale]/india/category/[superCategorySlug]: one group of topics as
 * cards, under the group's own small headings when it has them.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SectionTabs from "@/components/common/SectionTabs";
import ElectionPeriodNotice from "@/components/india/ElectionPeriodNotice";
import { GROUP_ICON } from "@/components/india/icons";
import s from "@/components/india/india.module.css";
import { indiaPage } from "@/components/india/page-text";
import { IndiaSection, NotCollected, PageCard, TopicCards } from "@/components/india/parts";
import { hueClass } from "@/lib/design/hues";
import { routing } from "@/i18n/routing";
import { sharePreview } from "@/lib/share-preview";
import { INDIA_MODULES } from "@/lib/india/india-modules";
import { getModulesForSuperCategory, getSuperCategoryBySlug, INDIA_SUPER_CATEGORIES } from "@/lib/india/india-super-categories";
import { groupBySubGroup, listTopics } from "@/lib/india/topics";

export const revalidate = 3600; // 1 hour

type Params = { params: Promise<{ locale: string; superCategorySlug: string }> };

export function generateStaticParams() {
  // The [locale] layout sets dynamicParams = false, so every valid pair is listed.
  return routing.locales.flatMap((locale) => INDIA_SUPER_CATEGORIES.map((g) => ({ locale, superCategorySlug: g.slug })));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, superCategorySlug } = await params;
  const group = getSuperCategoryBySlug(superCategorySlug);
  if (!group) return {};
  const [t, { names, rows }] = await Promise.all([getTranslations({ locale, namespace: "page_india-category" }), indiaPage(locale)]);
  const category = names.group(group);
  const { topics } = listTopics(getModulesForSuperCategory(group.slug, INDIA_MODULES), rows);
  const title = t("meta.title", { category });
  const description = t("meta.description", { category, n: topics.length });
  return { title, description, ...sharePreview({ locale, path: `/india/category/${group.slug}`, title, description }) };
}

export default async function IndiaGroupPage({ params }: Params) {
  const { locale, superCategorySlug } = await params;
  setRequestLocale(locale);
  const group = getSuperCategoryBySlug(superCategorySlug);
  if (!group) notFound();

  const [tc, page] = await Promise.all([getTranslations({ locale, namespace: "page_india-category" }), indiaPage(locale)]);
  const { t, rows, names, topicCard, groupTabs } = page;
  const { topics, empty } = listTopics(getModulesForSuperCategory(group.slug, INDIA_MODULES), rows);
  const parts = groupBySubGroup(topics);

  return (
    <main id="main-content" tabIndex={-1} className={`${s.main} ${s.stacked} ${hueClass(group.hue)}`}>
      <SectionTabs mode="pages" label={t("groups")} items={groupTabs((slug) => `/${locale}/india/category/${slug}`)} current={group.slug} />
      <div className={s.wrap}>
        <PageCard
          back={<Link href={`/${locale}/india`} className="ftp-page-back"><ArrowLeft size={16} aria-hidden /> {t("name")}</Link>}
          icon={GROUP_ICON[group.slug]}
          title={names.group(group)}
          lead={tc("lead", { n: topics.length })}
        />
        {group.slug === "governance" && <ElectionPeriodNotice locale={locale} />}
        {parts.map(({ subGroup, topics: list }) => (
          <IndiaSection key={subGroup ?? "-"} title={subGroup ? names.subGroup(subGroup) : parts.length === 1 ? tc("topics") : tc("other")}>
            <TopicCards topics={list.map(topicCard)} />
          </IndiaSection>
        ))}
        <NotCollected title={t("notCollected.title", { n: empty.length })} body={t("notCollected.body")} topics={empty.map((m) => ({ name: names.topic(m), emoji: m.emoji }))} />
      </div>
    </main>
  );
}
