/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// What you can do: what can I do for my district, right now?
//   one sentence → six things to do, those in
//   the news first; a row opens its three steps → for districts with
//   researched actions, those too, one closed list per area.
//
// /api/data/responsibility-news counts the last 14 days of news by topic with
// a plain rule table (src/lib/civic/news-topics.ts), no AI. The old
// per-district tips were removed on 25 Dec 2026: they were English only and
// most of their figures had no source.
"use client";

import { use, useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { LoadingShell, ModulePage, PageHeader, Section } from "@/components/district/ui";
import { ActionSheet, TopicSheet, type ResearchItem } from "@/components/district/civic/ResponsibilityParts";
import { Row, RowFold, Rows } from "@/components/services-2/rows";
import PageEnd from "@/components/services-1/PageEnd";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { apiQuery } from "@/lib/api-client";
import { districtActions } from "@/lib/civic/district-actions";
import type { NewsTopicId } from "@/lib/civic/news-topics";
import { getStateConfig } from "@/lib/constants/state-config";
import { moduleUrl } from "@/lib/page-queries";
import type { ResponsibilityNewsPayload } from "@/app/api/data/responsibility-news/route";

interface ResearchedResponse {
  data: { sections: { section: string; order: number; items: ResearchItem[] }[] } | null;
}

export default function ResponsibilityPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_responsibility");
  const mt = useModuleText();
  const name = useDistrictName(state, district);
  const [topicOpen, setTopicOpen] = useState<NewsTopicId | null>(null);
  const [actionOpen, setActionOpen] = useState<ResearchItem | null>(null);
  const closeTopic = useCallback(() => setTopicOpen(null), []);
  const closeAction = useCallback(() => setActionOpen(null), []);

  const { data: researched } = useQuery(apiQuery<ResearchedResponse>(moduleUrl("responsibility", state, district)));
  const { data: newsResp, isLoading } = useQuery(
    apiQuery<{ data: ResponsibilityNewsPayload | null }>(moduleUrl("responsibility-news", state, district, locale)),
  );

  const news = newsResp?.data ?? null;
  const topics = news?.topics ?? [];
  const inNews = (id: NewsTopicId) => topics.find((x) => x.topic === id);
  const actions = districtActions(topics.map((x) => x.topic), getStateConfig(state, district)?.gramPanchayatApplicable ?? true);
  const areas = [...(researched?.data?.sections ?? [])].sort((a, b) => a.order - b.order);

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("responsibility")}
        description={t(topics.length > 0 ? "answerNews" : "answer", { n: actions.length, name })}
        freshness={news?.latestAt && topics.length > 0 ? { asOf: news.latestAt, thresholdHours: 48 } : undefined}
      />

      {isLoading ? (
        <LoadingShell rows={3} />
      ) : (
        <div style={{ marginTop: 24 }}>
          <Rows label={mt.label("responsibility")}>
            {actions.map((id) => {
              const x = inNews(id);
              return (
                <Row
                  key={id}
                  title={t(`topics.${id}.action`)}
                  sub={x ? t("whyNow", { n: x.count, topic: t(`topics.${id}.label`) }) : t(`topics.${id}.step1`)}
                  onOpen={() => setTopicOpen(id)}
                />
              );
            })}
          </Rows>
        </div>
      )}

      {areas.length > 0 && (
        <Section title={t("researchedTitle", { name })}>
          <div style={{ display: "grid", gap: 12 }}>
            {areas.map((a) => (
              <RowFold key={a.section} title={`${a.section} (${a.items.length})`}>
                {a.items.map((item) => (
                  <Row key={item.action} title={item.action} titleLang="en" sub={item.reportTo.name ?? undefined} onOpen={() => setActionOpen(item)} />
                ))}
              </RowFold>
            ))}
          </div>
        </Section>
      )}

      <PageEnd module="responsibility" locale={locale} state={state} district={district} />

      <TopicSheet topic={topicOpen} news={topicOpen ? inNews(topicOpen) : undefined} onClose={closeTopic} base={`/${locale}/${state}/${district}`} state={state} />
      <ActionSheet item={actionOpen} onClose={closeAction} />
    </ModulePage>
  );
}
