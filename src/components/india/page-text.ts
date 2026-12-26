/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * What the India pages look up before they write anything: translators,
 * names and every figure (loaded once per request).
 */

import { createElement } from "react";
import { getTranslations } from "next-intl/server";
import type { SectionTab } from "@/components/common/SectionTabs";
import { getAllIndicators } from "@/lib/india/indicators";
import { INDIA_MODULES } from "@/lib/india/india-modules";
import { getModulesForSuperCategory, INDIA_SUPER_CATEGORIES } from "@/lib/india/india-super-categories";
import { meaningOf } from "@/lib/india/meaning";
import { listTopics, type Figure, type ListedTopic } from "@/lib/india/topics";
import { fmtDecimal } from "./format";
import { figureText, onlyRepeats } from "./figure-text";
import { INDIA_NS, indiaNames } from "./i18n";
import { GROUP_ICON } from "./icons";
import type { TopicCardData } from "./parts";

export async function indiaPage(locale: string) {
  const [t, tm, rows] = await Promise.all([
    getTranslations({ locale, namespace: INDIA_NS }),
    getTranslations({ locale, namespace: "page_india-module" }),
    getAllIndicators(),
  ]);
  const names = indiaNames(t);
  const text = (row: Figure) => figureText(t, tm, locale, row);

  /** What a figure means for one person, else its plain explanation; both stand on the topic's card. */
  const meaning = (row: Figure): { mean?: string; plain?: string } => {
    const m = meaningOf(row, rows);
    if (m) return { mean: t(`mean.${m.key}`, { n: m.key === "largerCountries" || m.key === "aroundEarth" ? m.n : fmtDecimal(locale, m.n) }) };
    const key = `simple.${row.moduleSlug}.${row.metricKey}`;
    return tm.has(key) ? { plain: tm(key) } : {};
  };

  return {
    t,
    tm,
    rows,
    names,
    text,
    /**
     * A topic as one card: its name, one figure, what the figure is and what it
     * means, date and source. A label that only repeats the name is left out,
     * and a plain explanation stands instead of the label, not under it. A topic
     * whose figures are all on the page already says what it is about.
     */
    topicCard({ module, row }: ListedTopic): TopicCardData {
      const base = { key: module.slug, name: names.topic(module), emoji: module.emoji, href: `/${locale}/india/${module.slug}` };
      if (!row) return { ...base, label: tm.has(`about.${module.slug}`) ? tm(`about.${module.slug}`) : t("constitutionRow") };
      const f = text(row);
      const { mean, plain } = meaning(row);
      if (plain) return { ...base, value: f.value, label: plain, note: `${f.when}, ${f.source}` };
      return { ...base, value: f.value, label: onlyRepeats(f.label, base.name, f.value) ? undefined : f.label, labelLang: f.labelLang, mean, note: `${f.when}, ${f.source}` };
    },
    /** The groups that have something to show, as links for the sticky bar. */
    groupTabs(href: (slug: string) => string): SectionTab[] {
      return INDIA_SUPER_CATEGORIES.filter((g) => listTopics(getModulesForSuperCategory(g.slug, INDIA_MODULES), rows).topics.length > 0).map((g) => ({
        key: g.slug,
        href: href(g.slug),
        label: names.group(g),
        icon: createElement(GROUP_ICON[g.slug], { size: 18 }),
        hue: g.hue,
      }));
    },
  };
}
