/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Local news (design v6): "What are the papers saying about my district?"
// (docs/MODULE-MAP.md: News = what the papers say, Alerts = official warnings)
//
//    PageHeader (how many stories, the biggest topic) → topic chips → ONE
//    list, newest first → who published them, in one line → AI summary →
//    Share / Compare.
//
//  A row says the headline, the publisher, when, and what it is about; a
//  story we could not sort carries no topic, never "General". A tap opens a
//  sheet (summary, date and time, topic, the data page it is about); the
//  arrow opens the original story in a new tab.
//
//  Every story says WHERE it came from and WHEN. Headlines and summaries are
//  live data (translated once in the backend when a translation exists; the
//  row's `lang` says which language it is in). Stories with the same headline
//  are shown once (the newest). Stories of several papers about one event
//  stand as one row, "2 papers wrote about this" (src/lib/news-groups.ts);
//  the sheet lists the others.
//
//  i18n: page_news (en / kn / hi).
"use client";

import { use, useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink } from "lucide-react";
import { newsSubject, type NewsSubject } from "@/lib/news-subject";
import { groupByEvent } from "@/lib/news-groups";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { useNews, type NewsItem } from "@/hooks/useRealtimeData";
import { useFreshness } from "@/hooks/useFreshness";
import { Chips, EmptyState, ErrorBlock, LoadingShell, ModulePage, PageHeader, PrimaryButton, Section, ToolbarButton } from "@/components/district/ui";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { cleanText } from "@/components/community/pageTools";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import AIInsightCard from "@/components/common/AIInsightCard";
import { CategoryGlyph } from "@/components/graphics/CategoryGlyph";
import { newsSubjectGlyph } from "@/components/graphics/category-map";
import NewsList, { type NewsRowItem } from "@/components/news/NewsList";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";

/** A story as the API returns it; `lang` is set when a stored translation was swapped in. */
type Story = NewsItem & { lang?: string };

/** The page_news translator, handed to small helpers. */
type T = ReturnType<typeof useTranslations>;

// Module tags: the news pipeline tags each story with the module it is about
// (targetModule); the label is page_news.moduleTags.<slug>.
const MODULE_TAGS = new Set([
  "leaders", "infrastructure", "budget", "water", "crops", "weather", "police", "elections", "education", "health", "transport",
  "schemes", "housing", "power", "courts", "industries", "jjm", "gram-panchayat", "alerts", "famous-personalities", "citizen-corner",
  "offices", "rti", "exams", "sugar-factory", "soil", "population",
]);

/**
 * A module tag that points at a real data page. "news" is the pipeline's
 * "no particular page" tag, so it is not a link.
 */
function linksToPage(slug: string | null | undefined): slug is string {
  return Boolean(slug && MODULE_TAGS.has(slug));
}

/** Module tags that are not a page of their own link to the page that holds them. */
const TAG_ROUTE: Record<string, string> = {
  leaders: "leadership",
  budget: "finance",
  education: "schools",
  "sugar-factory": "industries",
  soil: "farm",
};

/** Publishers named under the list. */
const TOP_PUBLISHERS = 5;
/** The topic of a story we could not sort; the filter also puts the small topics here. */
const UNSORTED: NewsSubject = "general";
/** Topics in the filter, with "Other" the eighth. */
const FILTER_TOPICS = 7;
/** Topics named in the simple words. */
const NAMED_TOPICS = 3;

/** What the story is about, from its headline (src/lib/news-subject.ts). */
const topicOf = (n: Story): NewsSubject => newsSubject(n);
const topicLabel = (t: T, topic: NewsSubject): string => t(`subjects.${topic}`);

function publisherOf(n: Story): string {
  return (n.publisher ?? n.source ?? "").trim();
}

/** The data page a story is about, as plain text: "Water and dams". */
function moduleTagLabel(t: T, slug: string): string {
  const key = `moduleTags.${slug}`;
  return t.has(key) ? t(key) : slug;
}

/** Headline, for spotting the same story twice in the feed. */
function headlineKey(n: Story): string {
  return cleanText(n.headline).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/**
 * Newest first, each story once: the feed can carry the same headline
 * twice (two fetches, or a paper and its syndication); keep the newest.
 */
function newestFirstOnce(list: Story[]): Story[] {
  const seenIds = new Set<string>();
  const seenHeadlines = new Set<string>();
  const out: Story[] = [];
  const sorted = [...list].sort((x, y) => (y.publishedAt ?? "").localeCompare(x.publishedAt ?? ""));
  for (const n of sorted) {
    const key = headlineKey(n);
    if (seenIds.has(n.id) || (key && seenHeadlines.has(key))) continue;
    seenIds.add(n.id);
    if (key) seenHeadlines.add(key);
    out.push(n);
  }
  return out;
}

/** Everything about one story. */
function StorySheet({ n, others, base, onClose }: { n: Story; others: Story[]; base: string; onClose: () => void }) {
  const t = useTranslations("page_news");
  const mt = useModuleText();
  const f = useFormat();
  const headline = cleanText(n.headline);
  const summary = n.summary ? cleanText(n.summary) : "";
  const slug = linksToPage(n.targetModule) ? n.targetModule : null;
  const route = slug ? TAG_ROUTE[slug] ?? slug : null;
  const topic = topicOf(n);
  const english = f.locale !== "en" && (!n.lang || n.lang === "en");

  return (
    <DetailSheet
      open
      onClose={onClose}
      title={headline}
      titleLang={n.lang}
      subtitle={publisherOf(n) || undefined}
      footer={
        <>
          {n.url && <PrimaryButton icon={ExternalLink} href={n.url} external>{t("openStory")}</PrimaryButton>}
          {route && <ToolbarButton href={`${base}/${route}`}>{t("seePage", { page: mt.label(route) })}</ToolbarButton>}
        </>
      }
    >
      {summary && summary !== headline && <p lang={n.lang} className="ftp-body ftp-prose">{summary}</p>}
      <DetailList
        rows={[
          {
            label: t("sheet.published"),
            value: (
              <span suppressHydrationWarning>
                {t("sheet.publishedValue", {
                  date: f.date(n.publishedAt, { day: "numeric", month: "long", year: "numeric" }),
                  time: f.time(n.publishedAt, { hour: "numeric", minute: "2-digit" }),
                  ago: f.ago(n.publishedAt),
                })}
              </span>
            ),
          },
          { label: t("sheet.topic"), value: topic === UNSORTED ? null : topicLabel(t, topic) },
          { label: t("sheet.about"), value: slug ? moduleTagLabel(t, slug) : null },
          { label: t("sheet.change"), value: n.moduleAction ?? null },
        ]}
      />
      {others.length > 0 && (
        <section>
          <h3 className="ftp-title" style={{ marginBottom: 8 }}>{t("sheet.others")}</h3>
          <NewsList
            newTabLabel={t("opensNewTab")}
            items={others.map((o) => ({
              id: o.id,
              headline: cleanText(o.headline),
              lang: o.lang,
              href: o.url,
              meta: [publisherOf(o) || t("unknownPublisher"), <time key="when" dateTime={o.publishedAt}>{f.date(o.publishedAt, { day: "numeric", month: "short" })}</time>],
            }))}
          />
        </section>
      )}
      <p className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>
        {english && <>{t("sheet.inEnglish")} </>}
        {t("sheet.note")}
      </p>
    </DetailSheet>
  );
}

function NewsPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_news");
  const tNo = useTranslations("noData");
  const f = useFormat();
  const base = `/${locale}/${state}/${district}`;
  const { data, isLoading, error } = useNews(district, state);
  const freshness = useFreshness(state, district).forModule("news");
  const districtName = useDistrictName(state, district);
  const [topic, setTopic] = useState<NewsSubject | "all">("all");
  const [selected, setSelected] = useState<Story | null>(null);
  const close = useCallback(() => setSelected(null), []);

  const stories = newestFirstOnce((data?.data ?? []) as Story[]);
  // One row per event: the newest story, with the other papers' beside it.
  const events = groupByEvent(stories, [district]);
  const news = events.map((e) => e.lead);
  const othersOf = (n: Story) => events.find((e) => e.lead.id === n.id)?.others ?? [];
  /** "2 papers wrote about this"; one paper that wrote twice is not two papers. */
  const papersOn = (n: Story): string | null => {
    const others = othersOf(n);
    if (others.length === 0) return null;
    const papers = new Set([n, ...others].map(publisherOf)).size;
    return papers > 1 ? t("papers", { n: papers }) : t("storiesOn", { n: others.length + 1 });
  };

  // Topics, biggest first (counted from the same list shown below).
  const counts = new Map<NewsSubject, number>();
  for (const n of news) counts.set(topicOf(n), (counts.get(topicOf(n)) ?? 0) + 1);
  const ranked = [...counts].filter(([c]) => c !== UNSORTED).sort((a, b) => b[1] - a[1]);
  const named = new Set(ranked.filter(([, n]) => n > 1).slice(0, FILTER_TOPICS).map(([c]) => c));
  /** The filter group of a story: its topic, or "Other" for a small one. */
  const groupOf = (n: Story): NewsSubject => (named.has(topicOf(n)) ? topicOf(n) : UNSORTED);
  const others = news.filter((n) => groupOf(n) === UNSORTED).length;
  const topicCounts = [...ranked.filter(([c]) => named.has(c)), ...(others ? [[UNSORTED, others] as const] : [])].map(([category, count]) => ({ category, count }));
  const activeTopic = topic === "all" || topicCounts.some((c) => c.category === topic) ? topic : "all";
  const shown = activeTopic === "all" ? news : news.filter((n) => groupOf(n) === activeTopic);
  const rows: NewsRowItem[] = shown.map((n) => {
    const topicName = topicOf(n) === UNSORTED ? null : topicLabel(t, topicOf(n));
    const pageLabel = linksToPage(n.targetModule) ? moduleTagLabel(t, n.targetModule) : null;
    return {
      id: n.id,
      headline: cleanText(n.headline),
      lang: n.lang,
      pick: newsSubjectGlyph(topicOf(n)),
      href: n.url,
      onOpen: () => setSelected(n),
      meta: [
        publisherOf(n) || t("unknownPublisher"),
        <time key="when" dateTime={n.publishedAt} title={f.date(n.publishedAt, { day: "numeric", month: "long", year: "numeric" })} suppressHydrationWarning>
          {f.ago(n.publishedAt)}
        </time>,
        topicName,
        papersOn(n) && <strong key="papers" style={{ fontWeight: 600, color: "var(--ftp-text)" }}>{papersOn(n)}</strong>,
      ],
      // The data page the story is about, when it is not just the topic again.
      tag: pageLabel && pageLabel !== topicName ? pageLabel : undefined,
    };
  });

  const latest = news.reduce<string | null>((max, n) => (!max || n.publishedAt > max ? n.publishedAt : max), null);
  // Publishers (the name shown on each card).
  const byPublisher = new Map<string, number>();
  for (const n of stories) {
    const name = publisherOf(n);
    if (name) byPublisher.set(name, (byPublisher.get(name) ?? 0) + 1);
  }
  const publisherCounts = Array.from(byPublisher, ([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  const rest = publisherCounts.length - TOP_PUBLISHERS;
  const publisherLine = publisherCounts.slice(0, TOP_PUBLISHERS).map((p) => `${p.name} (${f.number(p.count)})`).join(", ");

  const answer =
    news.length > 0
      ? t(ranked.length > 0 ? "simple" : "simpleNone", {
          district: districtName,
          topics: new Intl.ListFormat(f.intl, { type: "conjunction" }).format(ranked.slice(0, NAMED_TOPICS).map(([c]) => topicLabel(t, c).toLocaleLowerCase(f.intl))),
        })
      : undefined;

  return (
    <ModulePage>
      <PageHeader
        title={t("title")}
        description={answer}
        freshness={freshness?.asOf ? { asOf: freshness.asOf, status: freshness.status } : latest ? { asOf: latest } : undefined}
        source={{ label: "Google News" }}
      />

      {isLoading && <LoadingShell rows={5} />}
      {error && <ErrorBlock />}

      {!isLoading && !error && news.length === 0 && <EmptyState title={tNo("news.title")} body={tNo("news.body", { district: districtName })} />}

      {!isLoading && news.length > 0 && (
        <>
          <Section title={t("listTitle")}>
            {topicCounts.length > 1 && (
              <div style={{ marginBottom: 12 }}>
                <Chips
                  label={t("filterLabel")}
                  value={activeTopic}
                  onChange={(v) => setTopic(v as NewsSubject | "all")}
                  items={[
                    { value: "all", label: t("all") },
                    ...topicCounts.map((c) => ({ value: c.category, label: topicLabel(t, c.category), count: c.count, media: <CategoryGlyph pick={newsSubjectGlyph(c.category)} size={24} /> })),
                  ]}
                />
              </div>
            )}
            <NewsList
              key={activeTopic}
              items={rows}
              label={activeTopic === "all" ? t("all") : topicLabel(t, activeTopic)}
              newTabLabel={t("opensNewTab")}
              openOriginalLabel={(headline) => t("openStoryNamed", { headline })}
            />
            {publisherCounts.length > 1 && (
              <TopicWhy
                locale={locale}
                state={state}
                district={district}
                why={{ q: t("why.q"), a: `${t(rest > 0 ? "why.many" : "why.few", { list: publisherLine, n: rest })} ${t("why.a")}` }}
              />
            )}
          </Section>

          <AIInsightCard module="news" district={district} />
        </>
      )}

      <TopicNext locale={locale} state={state} district={district} topic="news" />

      <PageActions locale={locale} district={district} moduleSlug="news" shareText={answer} />

      {selected && <StorySheet n={selected} others={othersOf(selected)} base={base} onClose={close} />}
    </ModulePage>
  );
}

export default function NewsPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("news")}>
      <NewsPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
