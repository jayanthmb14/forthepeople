/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Figures of one topic that a reader wants side by side: the same measure for
 * India and a state, or lengths in km. Drawn as bars on the topic page, and
 * then not repeated as tiles. Pure; tested in tests/india-look.test.ts.
 */

import type { Figure } from "./topics";

export interface CompareSpec {
  /** Key of the title: page_india-module "compare.<id>". */
  id: string;
  /** First the figure the others are compared with. `name`: India, a state, or else the figure's own label. */
  rows: readonly { metricKey: string; name?: "india" | { state: string } }[];
}

const KERALA = { state: "kerala" };

export const COMPARE: Readonly<Record<string, readonly CompareSpec[]>> = {
  "health-overview": [
    { id: "lifeExpectancy", rows: [{ metricKey: "life_expectancy_years", name: "india" }, { metricKey: "state_leader_kerala_life_exp", name: KERALA }] },
    { id: "infantDeaths", rows: [{ metricKey: "infant_mortality_rate", name: "india" }, { metricKey: "state_leader_kerala_imr", name: KERALA }] },
  ],
  "infra-roads": [{ id: "roads", rows: [{ metricKey: "nh_length_km" }, { metricKey: "top_state_up_nh_km" }, { metricKey: "expressway_km" }] }],
};

export interface Compared {
  id: string;
  rows: { row: Figure; name?: "india" | { state: string } }[];
}

/** The comparisons that can be drawn: at least two figures, all in one unit. */
export function comparedFigures(slug: string, figures: readonly Figure[]): Compared[] {
  return (COMPARE[slug] ?? []).flatMap(({ id, rows }) => {
    const found = rows.flatMap(({ metricKey, name }) => {
      const row = figures.find((f) => f.metricKey === metricKey);
      return row ? [{ row, name }] : [];
    });
    const same = found.length > 1 && found[0].row.metricKey === rows[0].metricKey && found.every((f) => f.row.unit === found[0].row.unit);
    return same ? [{ id, rows: found }] : [];
  });
}
