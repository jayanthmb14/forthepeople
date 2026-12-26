/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// "Below Karnataka (75.4%) and India (73.0%)": a district's Census 2011 figure
// in words, in the reader's language (src/lib/census-compare.ts).
"use client";

import { useTranslations } from "next-intl";
import { useFormat, usePlaceText } from "@/i18n/client";
import { compareCensus2011, type CensusMeasure } from "@/lib/census-compare";

export function useCensusCompare(stateSlug: string) {
  const t = useTranslations("page_census");
  const f = useFormat();
  const place = usePlaceText();
  return (measure: CensusMeasure, value: number | null | undefined): string | undefined => {
    const groups = compareCensus2011(measure, stateSlug, value).map(({ side, peers }) =>
      t(side, {
        list: new Intl.ListFormat(f.intl, { style: "long", type: "conjunction" }).format(
          peers.map((p) => t("peer", { place: p.place === "india" ? t("india") : place.state(p.place), value: measure === "literacy" ? `${f.number(p.value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%` : f.number(p.value) })),
        ),
      }),
    );
    return groups.length > 0 ? groups.join(", ") : undefined;
  };
}
