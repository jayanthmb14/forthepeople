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
import { listTopics, type Figure, type ListedTopic } from "@/lib/india/topics";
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

  return {
    t,
    tm,
    rows,
    names,
    text,
    /**
     * A topic as one card: its name, one figure, what the figure is, date and
     * source. A label that only repeats the name is left out. A topic whose
     * figures are all on the page already says what it is about.
     */
    topicCard({ module, row }: ListedTopic): TopicCardData {
      const base = { key: module.slug, name: names.topic(module), emoji: module.emoji, href: `/${locale}/india/${module.slug}` };
      if (!row) return { ...base, label: tm.has(`about.${module.slug}`) ? tm(`about.${module.slug}`) : t("constitutionRow") };
      const f = text(row);
      return { ...base, value: f.value, label: onlyRepeats(f.label, base.name, f.value) ? undefined : f.label, labelLang: f.labelLang, note: `${f.when}, ${f.source}` };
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
