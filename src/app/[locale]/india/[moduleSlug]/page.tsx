/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * /[locale]/india/[moduleSlug]: one topic (src/components/india/TopicPage.tsx).
 * 404 for unknown slugs. The JSON-LD Dataset is machine-read metadata and
 * stays in English.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { indiaPage } from "@/components/india/page-text";
import TopicPage from "@/components/india/TopicPage";
import { routing } from "@/i18n/routing";
import { languageAlternates } from "@/i18n/seo";
import { INDIA_MODULES, getIndiaModuleBySlug } from "@/lib/india/india-modules";
import { INDIA_SOURCES } from "@/lib/india/india-sources";
import { figuresOf, hasContent, headlineOf } from "@/lib/india/topics";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://forthepeople.in";

export const revalidate = 3600; // 1 hour

type Params = { params: Promise<{ locale: string; moduleSlug: string }> };

export function generateStaticParams() {
  // Every language × every topic: the [locale] layout sets `dynamicParams =
  // false`, so a pair missing from this list is a 404.
  return routing.locales.flatMap((locale) => INDIA_MODULES.map((m) => ({ locale, moduleSlug: m.slug })));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, moduleSlug } = await params;
  const mod = getIndiaModuleBySlug(moduleSlug);
  if (!mod) return {};
  const { tm, rows, names, text } = await indiaPage(locale);
  const headline = headlineOf(rows[mod.slug] ?? []);
  const topic = names.topic(mod);
  const title = tm("meta.title", { module: topic });
  const f = headline && text(headline);
  const answer = f ? tm("answer", { label: f.label, value: f.value }) : hasContent(mod.slug, []) ? tm("constitution.lead") : null;
  const description = answer ? tm("meta.description", { answer }) : tm("meta.descriptionNone", { module: topic });
  const alternates = languageAlternates(`/india/${mod.slug}`, locale);
  return {
    title,
    description,
    alternates,
    openGraph: { title, description, url: alternates.canonical, siteName: "ForThePeople.in", type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function IndiaTopicRoute({ params }: Params) {
  const { locale, moduleSlug } = await params;
  setRequestLocale(locale);
  const mod = getIndiaModuleBySlug(moduleSlug);
  if (!mod) notFound();

  // schema.org/Dataset, only for a topic that has figures.
  const en = await indiaPage("en");
  const figures = figuresOf(en.rows[mod.slug] ?? []);
  const dataset = figures.length > 0 && {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${mod.title}: India`,
    description: `Published figures for India with date and source: ${figures.slice(0, 8).map((r) => en.text(r).label).join(", ")}.`,
    url: `${BASE_URL}/${locale}/india/${mod.slug}`,
    license: "https://data.gov.in/national-data-sharing-and-accessibility-policy-ndsap-0",
    isAccessibleForFree: true,
    creator: { "@type": "Organization", name: "ForThePeople.in", url: BASE_URL },
    distribution: mod.sources
      .map((x) => INDIA_SOURCES[x.sourceKey])
      .filter(Boolean)
      .map((src) => ({ "@type": "DataDownload", contentUrl: src.url, name: src.name })),
  };

  return (
    <>
      {dataset && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dataset) }} />}
      <TopicPage locale={locale} module={mod} />
    </>
  );
}
