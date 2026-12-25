/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// A topic page in a district we have no figures for: the page still says why,
// and where a person can look or ask. One look for every such topic.
//    useNotCollected(topic)  { missing, why }: `why` is the page's answer line
//    <NotCollected …/>       cards: the official website, ask by RTI, and one
//                            topic beside this one that has data here
// Words: "page_missing". Share is left out there (PageActions).
"use client";

import { FilePen, Landmark, type LucideIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { CardGrid, Section } from "@/components/district/ui";
import { CARD_COLS, LinkCard } from "@/components/services-2/cards";
import { hostOf } from "@/components/services-2/kit";
import { useFreshness } from "@/hooks/useFreshness";
import { useDistrictName, useModuleText, usePlaceText } from "@/i18n/client";
import { topicApplies } from "@/lib/constants/state-config";
import { getModuleMeta } from "@/lib/design/hues";
import { topicHasContent } from "@/lib/freshness";
import { modulePortal } from "./shell/sources";

/** The topics beside each topic, best first; the first with data here is offered. */
const BESIDE: Record<string, readonly string[]> = {
  finance: ["infrastructure"],
  water: ["jjm", "weather"],
  jjm: ["water", "weather"],
  power: ["weather"],
  transport: ["infrastructure"],
  crops: ["weather"],
  housing: ["schemes"],
  services: ["offices", "schemes"],
  "famous-personalities": ["population"],
};

/** Is this topic without any figures for the district, and the sentence that says so. */
export function useNotCollected(topic: string, state: string, district: string): { missing: boolean; why: string } {
  const t = useTranslations("page_missing");
  const fresh = useFreshness(state, district);
  const name = useDistrictName(state, district);
  const missing = fresh.primary(topic)?.status === "not_collected" && !topicHasContent(topic, fresh.datasets) && topicApplies(topic, state, district);
  return { missing, why: t(t.has(`why.${topic}`) ? `why.${topic}` : "why.other", { district: name }) };
}

export interface Portal {
  icon?: LucideIcon;
  title: string;
  titleLang?: string;
  sub?: string;
  href: string;
}

/**
 * @prop portals  The official websites to show; left out, the topic's own
 *                portal (modulePortal) under its host name.
 * @prop rti      The office behind the topic can be asked by RTI (default).
 */
export default function NotCollected({ topic, state, district, portals, rti = true }: { topic: string; state: string; district: string; portals?: Portal[]; rti?: boolean }) {
  const t = useTranslations("page_missing");
  const mt = useModuleText();
  const place = usePlaceText();
  const locale = useLocale();
  const fresh = useFreshness(state, district);
  const base = `/${locale}/${state}/${district}`;
  const own = modulePortal(topic, state, district);
  const sites: Portal[] =
    portals ??
    (own
      ? [{
          href: own,
          title: t.has(`portal.${topic}.title`) ? t(`portal.${topic}.title`, { state: place.state(state) }) : hostOf(own),
          sub: t.has(`portal.${topic}.sub`) ? t(`portal.${topic}.sub`) : undefined,
        }]
      : []);
  const beside = (BESIDE[topic] ?? []).find((x) => topicHasContent(x, fresh.datasets) && topicApplies(x, state, district));

  return (
    <Section title={t("title")}>
      <CardGrid cols={CARD_COLS}>
        {sites.map((p) => (
          <LinkCard key={p.href} icon={p.icon ?? Landmark} title={p.title} titleLang={p.titleLang} sub={p.sub ?? t("portal.other")} hint={t("open")} href={p.href} />
        ))}
        {rti && <LinkCard icon={FilePen} title={t(t.has(`rti.${topic}`) ? `rti.${topic}` : "rti.title")} sub={t("rti.sub")} hint={t("rti.hint")} href={`${base}/file-rti`} />}
        {beside && <LinkCard topic={beside} emoji={getModuleMeta(beside)?.emoji} title={mt.label(beside)} sub={t(t.has(`beside.${topic}`) ? `beside.${topic}` : "beside.other")} hint={t("see")} href={`${base}/${beside}`} />}
      </CardGrid>
    </Section>
  );
}
