/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  ModuleNews — "Related news" block at the bottom of every module page
// ═══════════════════════════════════════════════════════════════════════
//
//  Design v3 "Civic Ledger" (CONCEPT-v3 §5, Module page). Reads the
//  district's news and keeps only the articles the AI news pipeline
//  tagged for THIS module (targetModule === module) whose own words back
//  that tag (related, from src/lib/related-news.ts). Renders nothing when
//  there are none — an empty "Related news" heading helps no one.
//
//  v5.6 (Sept 2026): the same quiet list as the news page (NewsList,
//  src/components/news): one row per story, the headline on one line, then
//  "publisher · when" in small grey text. The whole row is the link to the
//  original article when we have one (big touch target on phones). No
//  emoji, no colours other than tokens; the small picture is the story's subject.
//
"use client";

import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/client";
import Link from "next/link";
import { Section } from "@/components/district/ui";
import NewsList from "@/components/news/NewsList";
import { useQuery } from "@tanstack/react-query";
import { apiQuery } from "@/lib/api-client";
import { relatedNews } from "@/lib/page-queries";
import { newsStoryGlyph } from "@/components/graphics/category-map";
import { newsSubject } from "@/lib/news-subject";
import { useClientNow } from "@/hooks/useClientNow";

/** An accident report older than this is no help on a topic page; it stays on the news page. */
const OLD_ACCIDENT_DAYS = 7;

/** News feeds sometimes leave HTML entities in headlines — tidy them up. */
function cleanHtml(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

interface ModuleNewsProps {
  district: string;
  state: string;
  locale: string;
  /** Module slug, e.g. "crops". Only articles tagged for it are shown. */
  module: string;
  /** Maximum number of articles (default 3). */
  limit?: number;
}

export default function ModuleNews({ district, state, locale, module, limit = 3 }: ModuleNewsProps) {
  const t = useTranslations("moduleNews");
  const f = useFormat();
  const now = useClientNow();
  const { data } = useQuery(apiQuery(relatedNews(module, state, district, locale, limit)));

  const news = data?.filter((n) => !(newsSubject(n) === "accident" && now - Date.parse(n.publishedAt) > OLD_ACCIDENT_DAYS * 86_400_000));

  // Nothing tagged for this module (or still loading) → render nothing.
  if (!news || news.length === 0) return null;

  const base = `/${locale}/${state}/${district}`;

  return (
    <Section
      title={t("relatedNews")}
      action={
        <Link href={`${base}/news`} className="ftp-link">
          {t("viewAllNews")}
        </Link>
      }
    >
      <NewsList
        newTabLabel={t("opensOriginal")}
        items={news.map((n) => ({
          id: n.id,
          headline: cleanHtml(n.headline),
          lang: n.lang ?? "en",
          pick: newsStoryGlyph({ headline: n.headline, targetModule: module }),
          href: n.url,
          meta: [
            (n.publisher || n.source || "").trim(),
            <time key="when" dateTime={n.publishedAt} suppressHydrationWarning>
              {f.ago(n.publishedAt)}
            </time>,
          ],
        }))}
      />
    </Section>
  );
}
