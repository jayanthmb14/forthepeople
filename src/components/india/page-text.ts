/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * What the India pages look up before they write anything: translators,
 * names and every figure (loaded once per request).
 */

import { getTranslations } from "next-intl/server";
import { getAllIndicators } from "@/lib/india/indicators";
import { INDIA_MODULES } from "@/lib/india/india-modules";
import { getModulesForSuperCategory, INDIA_SUPER_CATEGORIES } from "@/lib/india/india-super-categories";
import { listTopics, type Figure, type ListedTopic } from "@/lib/india/topics";
import { figureText } from "./figure-text";
import { INDIA_NS, indiaNames } from "./i18n";
import type { ListRow } from "./parts";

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
    /** A topic as one row: its name, one figure, what the figure is, date and source. */
    topicRow({ module, row }: ListedTopic): ListRow {
      const base = { key: module.slug, name: names.topic(module), href: `/${locale}/india/${module.slug}` };
      if (!row) return { ...base, note: module.contentType === "data" || rows[module.slug]?.some((r) => r.value !== null) ? t("alreadyShown") : t("constitutionRow") };
      const f = text(row);
      return { ...base, value: f.value, note: `${f.label}, ${f.when}, ${f.source}` };
    },
    /** The groups that have something to show, as links for the sticky bar. */
    groupTabs(href: (slug: string) => string) {
      return INDIA_SUPER_CATEGORIES.filter((g) => listTopics(getModulesForSuperCategory(g.slug, INDIA_MODULES), rows).topics.length > 0).map((g) => ({
        key: g.slug,
        href: href(g.slug),
        label: names.group(g),
      }));
    },
  };
}
