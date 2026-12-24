/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  What you can do — module page (v4.1, docs/LAYOUT.md recipe)
// ═══════════════════════════════════════════════════════════════════════
//  The question: "What can I do for my district, right now?"
//  The answer, in one sentence: "In the last 2 weeks most news about
//  Mandya was about water (5 stories), so saving water is at the top."
//
//  ModulePage → PageHeader → Explainer → 4 StatTiles → the picture row
//  (this fortnight's news by topic as a bar chart, beside "Who to call":
//  four tap-to-call numbers and a link to "Helplines & your rights") →
//  "Because of what's in the news" (one numbered row per busy topic; tap →
//  steps, why, the headlines, helpline) → "All the things you can do":
//  area chips, then one white card per area with every action listed
//  (researched districts: what, why, whom to tell, call / website inline,
//  "Details" → the source) → "What <district> can become" → areas ring →
//  CSV · Share · Compare.
//  v5.5 (owner, 28 Sep 2026): mostly white — colour only on small things
//  (a number, a check mark, a link); charts in the chart blue.
//
//  Responsibilities change with the news: /api/data/responsibility-news
//  counts the district's last 14 days of news by topic with a plain rule
//  table (src/lib/civic/news-topics.ts), no AI. When there is no news, the
//  page says so and keeps its usual order.
//
//  Data paths for the actions, unchanged: researched district actions from
//  /api/data/responsibility, else the general guide (responsibility-
//  content.ts, English reference text). Interface text: the
//  "page_responsibility" namespace.
"use client";

import { SHARE_MIN_ITEMS } from "@/lib/top-share";
import { use, useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { Flame, Megaphone } from "lucide-react";
import {
  Card,
  Chips,
  LoadingShell,
  ModulePage,
  PageHeader,
  Section,
  StatStrip,
  StatTile,
} from "@/components/district/ui";
import { ChartCard, Explainer } from "@/components/district/visuals";
import { IconPictogram, PageActions } from "@/components/district/page-kit";
import { HueDonut } from "@/components/district/civic/HueDonut";
import {
  ActionSheet,
  AreaChecklist,
  ProjectionCard,
  ResearchArea,
  TopicChart,
  TopicList,
  TopicSheet,
  WhoToCall,
  useTopicText,
  type ResearchItem,
} from "@/components/district/civic/ResponsibilityParts";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { getResponsibilityContent } from "@/lib/constants/responsibility-content";
import { topicRule } from "@/lib/civic/news-topics";
import type { NewsTopicCount, ResponsibilityNewsPayload } from "@/app/api/data/responsibility-news/route";
import knDict from "@/dictionaries/kn.json";

type DistrictSpecificSection = {
  section: string;
  icon: string;
  order: number;
  items: ResearchItem[];
};

type ResponsibilityApiResponse = {
  data: {
    districtName: string;
    districtSlug: string;
    sections: DistrictSpecificSection[];
    itemCount: number;
  } | null;
  fallback: "generic" | null;
};

/** Topic cards shown in "Because of what's in the news". */
const TOP_TOPICS = 4;

/** Turn rows into a CSV file and start a download in the browser. */
function downloadCsv(filename: string, rows: Array<Record<string, string | number | null | undefined>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

interface AreaCount {
  key: string;
  label: string;
  value: number;
}

/** Chart: how the actions spread across areas (hidden with fewer than two areas or five actions). */
function AreasRing({ areas }: { areas: AreaCount[] }) {
  const t = useTranslations("page_responsibility");
  const f = useFormat();
  const total = areas.reduce((n, a) => n + a.value, 0);
  if (areas.length < 2 || total < SHARE_MIN_ITEMS) return null;
  const sorted = [...areas].sort((a, b) => b.value - a.value);
  const top = sorted[0];
  const tied = sorted.filter((a) => a.value === top.value).length;
  const simple =
    tied === sorted.length
      ? t("chartEven", { n: f.number(top.value) })
      : tied > 1
        ? t("chartTied", { count: f.number(tied), n: f.number(top.value) })
        : t.rich("chartTop", { top: top.label, n: f.number(top.value), total: f.number(total), b: (c) => <strong>{c}</strong> });
  const summary = sorted.map((a) => `${a.label}: ${f.number(a.value)}`).join(", ");
  return (
    <ChartCard
      title={t("chartTitle")}
      units={t("chartUnits")}
      simple={simple}
      table={sorted.map((a) => ({ label: a.label, value: f.number(a.value) }))}
    >
      <HueDonut
        slices={areas.map((a) => ({ key: a.key, label: a.label, value: a.value }))}
        centerValue={f.number(total)}
        centerLabel={t("chartCenter", { n: total })}
        ariaLabel={t("chartAria", { summary })}
        otherLabel={t("otherAreas")}
      />
    </ChartCard>
  );
}

export default function ResponsibilityPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_responsibility");
  const mt = useModuleText();
  const f = useFormat();
  const topicText = useTopicText();
  const districtName = useDistrictName(state, district);
  const base = `/${locale}/${state}/${district}`;
  const [area, setArea] = useState("all");
  const [topicOpen, setTopicOpen] = useState<NewsTopicCount | null>(null);
  const [actionOpen, setActionOpen] = useState<{ item: ResearchItem; area: string } | null>(null);
  const closeTopic = useCallback(() => setTopicOpen(null), []);
  const closeAction = useCallback(() => setActionOpen(null), []);

  const { data: apiData, isLoading } = useQuery<ResponsibilityApiResponse>({
    queryKey: ["responsibility", state, district],
    queryFn: () => fetch(`/api/data/responsibility?state=${state}&district=${district}`).then((r) => r.json()),
    staleTime: 5 * 60 * 1000,
  });
  const { data: newsResp, isLoading: newsLoading, isError: newsError } = useQuery<{ data: ResponsibilityNewsPayload | null }>({
    queryKey: ["responsibility-news", state, district, locale],
    queryFn: () => fetch(`/api/data/responsibility-news?state=${state}&district=${district}&locale=${locale}`).then((r) => r.json()),
    staleTime: 10 * 60 * 1000,
  });

  const districtSpecific = apiData?.data && apiData.data.sections.length > 0 ? apiData.data : null;
  const genericContent = getResponsibilityContent(district);
  const titleLocal = state === "karnataka" ? knDict.modules.responsibility : undefined;
  const moduleTitle = mt.label("responsibility");
  const b = (c: React.ReactNode) => <strong>{c}</strong>;

  // ── News → topics ─────────────────────────────────────────────────
  const news = newsResp?.data ?? null;
  const newsFailed = newsError || (newsResp !== undefined && !news);
  const topics = news?.topics ?? [];
  const topTopics = topics.slice(0, TOP_TOPICS);
  // Named only when one topic is clearly first among enough stories.
  const first = topTopics[0];
  const lead = first && news && news.totalStories >= SHARE_MIN_ITEMS && first.count > (topTopics[1]?.count ?? 0) ? first : null;
  // An area of actions is "in the news" when a busy topic points at it.
  const areaInNews = (title: string) => topTopics.some((x) => topicRule(x.topic)?.areas?.test(title));
  const newsRank = (title: string) => {
    const i = topTopics.findIndex((x) => topicRule(x.topic)?.areas?.test(title));
    return i === -1 ? TOP_TOPICS : i;
  };

  // ── Actions ───────────────────────────────────────────────────────
  const specificSections = districtSpecific
    ? [...districtSpecific.sections].sort((a, c) => newsRank(a.section) - newsRank(c.section) || a.order - c.order)
    : [];
  const specificItems = specificSections.flatMap((s) => s.items);
  const withContact = specificItems.filter((item) => item.reportTo?.name).length;
  const contactShare = specificItems.length > 0 ? withContact / specificItems.length : 0;

  const genericActionSections = genericContent.sections
    .filter((s) => !s.isProjection)
    .map((s, i) => ({ ...s, i }))
    .sort((a, c) => newsRank(a.title) - newsRank(c.title) || a.i - c.i);
  const genericProjection = genericContent.sections.find((s) => s.isProjection) ?? null;
  const genericActionCount = genericActionSections.reduce((n, s) => n + s.items.length, 0);

  const actionCount = districtSpecific ? districtSpecific.itemCount : genericActionCount;
  const areaCount = districtSpecific ? districtSpecific.sections.length : genericActionSections.length;
  const areas: AreaCount[] = districtSpecific
    ? specificSections.map((s) => ({ key: s.section, label: s.section, value: s.items.length }))
    : genericActionSections.map((s) => ({ key: s.title, label: s.title, value: s.items.length }));

  const onCsv = () =>
    districtSpecific
      ? downloadCsv(
          `${district}-responsibility.csv`,
          districtSpecific.sections.flatMap((s) =>
            s.items.map((item) => ({
              section: s.section,
              action: item.action,
              why_relevant: item.whyRelevant,
              report_to: item.reportTo?.name ?? "",
              report_url: item.reportTo?.url ?? "",
              report_phone: item.reportTo?.phone ?? "",
              source: item.sourceNotes ?? "",
            })),
          ),
        )
      : downloadCsv(
          `${district}-responsibility.csv`,
          genericContent.sections.flatMap((s) => s.items.map((item) => ({ section: s.title, action: item }))),
        );

  const chipItems = [
    { value: "all", label: t("all"), count: actionCount },
    ...areas.map((a) => ({ value: a.key, label: a.label, count: a.value })),
  ];
  // The chosen area may not exist after the data changes (another district).
  const shownArea = areas.some((a) => a.key === area) ? area : "all";

  // The picture: what the news is about; without news, the contact
  // pictogram (researched districts) explains the list instead.
  const picture =
    topics.length > 0 ? (
      <TopicChart topics={topics} name={districtName} latestAt={news?.latestAt ?? null} />
    ) : districtSpecific && withContact > 0 ? (
      <Card padding={18}>
        <IconPictogram icon={Megaphone} filled={contactShare * 10} label={t("pictogramContact", { n: Math.round(contactShare * 10) })} />
      </Card>
    ) : null;

  return (
    <ModulePage>
      <PageHeader
        icon={Flame}
        title={moduleTitle}
        titleLocal={titleLocal}
        description={districtSpecific ? t("descSpecific", { name: districtName }) : t("descGeneric", { name: districtName })}
        backHref={base}
        freshness={news?.latestAt ? { asOf: news.latestAt, thresholdHours: 48 } : undefined}
      />

      {!isLoading && !newsLoading && (
        <Explainer>
          {lead
            ? t.rich("simpleNews", {
                share: news !== null && lead.count * 2 > news.totalStories ? "most" : "largest",
                name: districtName,
                topic: topicText.label(lead.topic),
                n: lead.count,
                action: topicText.action(lead.topic),
                b,
              })
            : districtSpecific
              ? t.rich("simpleSpecific", { n: actionCount, areas: areaCount, name: districtName, b })
              : t.rich("simpleGeneric", { n: genericActionCount, areas: areaCount, name: districtName, b })}
        </Explainer>
      )}

      {(isLoading || newsLoading) && <LoadingShell rows={3} />}

      {!isLoading && (
        <StatStrip>
          {news && <StatTile label={t("tileNews")} value={f.number(news.totalStories)} sub={t("tileNewsSub", { n: news.topicalStories })} />}
          {lead && (
            <StatTile
              label={t("tileTopTopic")}
              value={topicText.label(lead.topic)}
              sub={t("tileTopTopicSub", { n: lead.count })}
              countUp={false}
            />
          )}
          <StatTile label={t("tileActions")} value={f.number(actionCount)} sub={t("tileActionsSub", { areas: areaCount })} />
          {districtSpecific ? (
            <StatTile label={t("tileContacts")} value={f.number(withContact)} sub={t("tileContactsSub")} />
          ) : (
            <StatTile label={t("tileAreas")} value={f.number(areaCount)} sub={t("tileAreasSub")} />
          )}
        </StatStrip>
      )}

      {/* The picture row: the news chart (or the contact pictogram) beside who to call. */}
      {!isLoading && (
        <div className={picture ? "ftp-picture-row" : undefined} style={{ marginTop: 16, maxWidth: picture ? undefined : 560 }}>
          {picture}
          <WhoToCall state={state} base={base} />
        </div>
      )}

      {/* Because of what's in the news */}
      {!newsLoading && (
        <Section title={t("newsTitle")}>
          {topTopics.length > 0 ? (
            <>
              <p className="ftp-body" style={{ margin: "-6px 0 12px", color: "var(--ftp-text-2)", fontSize: 14, lineHeight: "21px" }}>
                {t("newsLead", { name: districtName })}
              </p>
              <TopicList topics={topTopics} onOpen={setTopicOpen} />
            </>
          ) : (
            <p className="ftp-body" style={{ color: "var(--ftp-text-2)", fontSize: 14, lineHeight: "21px" }}>
              {newsFailed ? t("newsError") : t("newsNone", { name: districtName })}
            </p>
          )}
        </Section>
      )}

      {/* All the things you can do: one white card per area, every action listed. */}
      {!isLoading && (
        <Section title={t("allTitle")}>
          <p className="ftp-body" style={{ margin: "-6px 0 12px", color: "var(--ftp-text-2)", fontSize: 14, lineHeight: "21px" }}>
            {topTopics.length > 0 ? t("allLeadNews") : t("allLead")}
          </p>
          {areas.length > 1 && (
            <div style={{ marginBottom: 12 }}>
              <Chips label={t("chipsLabel")} value={shownArea} onChange={setArea} items={chipItems} />
            </div>
          )}
          {districtSpecific ? (
            <>
              <div className="ftp-grid" style={{ ["--ftp-grid-min" as string]: "520px", alignItems: "start" } as React.CSSProperties}>
                {specificSections
                  .filter((s) => shownArea === "all" || s.section === shownArea)
                  .map((s) => (
                    <ResearchArea
                      key={s.section}
                      title={s.section}
                      items={s.items}
                      inNews={areaInNews(s.section)}
                      onOpen={(item) => setActionOpen({ item, area: s.section })}
                    />
                  ))}
              </div>
              <p className="ftp-body" style={{ color: "var(--ftp-text-2)", marginTop: 16 }}>
                {t("footSpecific")}
              </p>
            </>
          ) : (
            <>
              <div className="ftp-grid" style={{ ["--ftp-grid-min" as string]: "340px", alignItems: "start" } as React.CSSProperties}>
                {genericActionSections
                  .filter((s) => shownArea === "all" || s.title === shownArea)
                  .map((s) => (
                    <AreaChecklist key={s.title} title={s.title} items={s.items} inNews={areaInNews(s.title)} />
                  ))}
              </div>
              {genericProjection && shownArea === "all" && (
                <div style={{ marginTop: 16 }}>
                  <ProjectionCard
                    title={genericProjection.title}
                    lead={t("projectionLead", { name: districtName })}
                    items={genericProjection.items}
                  />
                </div>
              )}
              <p className="ftp-body" style={{ color: "var(--ftp-text-2)", marginTop: 16 }}>
                {t("footGeneric", { name: districtName })}
              </p>
            </>
          )}
        </Section>
      )}

      {/* How the actions spread across areas (hidden with fewer than two). */}
      {!isLoading && areas.length >= 2 && (
        <div style={{ marginTop: 28, maxWidth: 640 }}>
          <AreasRing areas={areas} />
        </div>
      )}

      <div style={{ marginTop: 28 }}>
        <PageActions locale={locale} district={district} moduleSlug="responsibility" onCsv={isLoading ? undefined : onCsv} csvLabel={t("downloadCsv")} />
      </div>

      <TopicSheet x={topicOpen} onClose={closeTopic} name={districtName} base={base} />
      <ActionSheet open={actionOpen} onClose={closeAction} />
    </ModulePage>
  );
}
