/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The two sheets of "What you can do" (responsibility):
//   TopicSheet   one thing to do: three steps, and the news behind it
//   ActionSheet  one researched action: why here, whom to tell, the source
// and the pictures of the page: TOPIC_ICON per thing to do, areaIcon per area.
// Headlines and researched actions are data and are shown as written.
"use client";

import { useTranslations } from "next-intl";
import {
  BookOpen, Bug, CarFront, Droplets, Globe, GraduationCap, HandCoins, HeartPulse, Megaphone, Phone, ShieldAlert, ShieldCheck, Sprout,
  ThermometerSun, TrafficCone, Trash2, TreePine, UserRound, Vote, Waves, Wind, Zap, type LucideIcon,
} from "lucide-react";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { HowItWorks } from "@/components/district/visuals";
import { ActionLink, SheetBlock, SheetNote, SheetSmall, hostOf, telHref } from "@/components/services-2/kit";
import { Row, Rows } from "@/components/services-2/rows";
import { useFormat, useModuleText } from "@/i18n/client";
import { topicRule, type NewsTopicId } from "@/lib/civic/news-topics";
import { ambulanceNumber } from "@/lib/civic/ambulance";
import type { NewsTopicCount } from "@/app/api/data/responsibility-news/route";

export interface ResearchItem {
  action: string;
  whyRelevant: string;
  reportTo: { name: string | null; url: string | null; phone: string | null };
  sourceNotes: string | null;
}

export const TOPIC_ICON: Record<NewsTopicId, LucideIcon> = {
  dengue: Bug,
  flood: Waves,
  heat: ThermometerSun,
  cyber: ShieldAlert,
  water: Droplets,
  air: Wind,
  waste: Trash2,
  roads: TrafficCone,
  traffic: CarFront,
  power: Zap,
  farming: Sprout,
  health: HeartPulse,
  elections: Vote,
  schemes: HandCoins,
  schools: GraduationCap,
  safety: ShieldCheck,
  civic: Megaphone,
};

/** Researched areas come with their own English names; the first rule that fits gives the picture. */
const AREA_RULES: Array<[RegExp, LucideIcon]> = [
  [/flood|rain|drain/i, Waves],
  [/water|lake|river/i, Droplets],
  [/traffic|transport|parking/i, CarFront],
  [/road|pothole/i, TrafficCone],
  [/air|pollution|noise/i, Wind],
  [/waste|garbage|clean|sanitation/i, Trash2],
  [/tree|heritage|green|environment|forest|hill/i, TreePine],
  [/health|hospital/i, HeartPulse],
  [/school|education|youth/i, GraduationCap],
  [/farm|agri|crop/i, Sprout],
  [/power|electric|energy/i, Zap],
  [/safety|crime|police|women/i, ShieldCheck],
];

export function areaIcon(name: string): LucideIcon {
  return AREA_RULES.find(([re]) => re.test(name))?.[1] ?? Megaphone;
}

export function TopicSheet({ topic, news, onClose, base, state }: { topic: NewsTopicId | null; news?: NewsTopicCount; onClose: () => void; base: string; state: string }) {
  const t = useTranslations("page_responsibility");
  const f = useFormat();
  const mt = useModuleText();
  if (!topic) return null;
  const rule = topicRule(topic);
  const ambulance = ambulanceNumber(state);
  const helpline = rule?.helpline === "ambulance" ? ambulance : rule?.helpline;
  return (
    <DetailSheet
      open
      onClose={onClose}
      icon={TOPIC_ICON[topic]}
      title={t(`topics.${topic}.action`)}
      footer={
        helpline || rule?.site || rule?.module ? (
          <>
            {helpline && <ActionLink href={telHref(helpline)} primary>{t("sheet.call", { number: helpline })}</ActionLink>}
            {rule?.site && <ActionLink href={rule.site} primary={!helpline} newTab>{t("sheet.site")}</ActionLink>}
            {rule?.module && <ActionLink href={`${base}/${rule.module}`} primary={!helpline && !rule?.site}>{t("sheet.moreOn", { module: mt.label(rule.module) })}</ActionLink>}
          </>
        ) : undefined
      }
    >
      <HowItWorks steps={(["step1", "step2", "step3"] as const).map((k) => ({ title: t(`topics.${topic}.${k}`, { ambulance }) }))} />
      {news && news.headlines.length > 0 && (
        <SheetBlock title={t("whyNow", { n: news.count, topic: t(`topics.${topic}.label`) })}>
          <Rows>
            {news.headlines.map((h) => (
              <Row
                key={h.id}
                href={h.url}
                title={h.title}
                titleLang={h.lang}
                sub={`${h.publisher?.trim() || h.source} · ${f.date(h.publishedAt, { day: "numeric", month: "short", year: "numeric" })}`}
              />
            ))}
          </Rows>
        </SheetBlock>
      )}
    </DetailSheet>
  );
}

export function ActionSheet({ item, icon, onClose }: { item: ResearchItem | null; icon?: LucideIcon; onClose: () => void }) {
  const t = useTranslations("page_responsibility");
  if (!item) return null;
  const { name, phone, url } = item.reportTo;
  return (
    <DetailSheet
      open
      onClose={onClose}
      icon={icon}
      title={item.action}
      titleLang="en"
      footer={
        phone || url ? (
          <>
            {phone && <ActionLink href={telHref(phone)} primary>{t("sheet.call", { number: phone })}</ActionLink>}
            {url && <ActionLink href={url} primary={!phone} newTab>{t("sheet.visitPortal")}</ActionLink>}
          </>
        ) : undefined
      }
    >
      <SheetNote lang="en">{item.whyRelevant}</SheetNote>
      <DetailList
        rows={[
          { icon: UserRound, label: t("sheet.who"), value: name },
          { icon: Phone, label: t("sheet.phone"), value: phone },
          { icon: Globe, label: t("sheet.website"), value: url ? hostOf(url) : null },
          { icon: BookOpen, label: t("sheet.source"), value: item.sourceNotes },
        ]}
      />
      {(phone || url) && <SheetSmall>{t("sheet.checkNote")}</SheetSmall>}
    </DetailSheet>
  );
}
