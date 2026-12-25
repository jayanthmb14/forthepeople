/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// PopulationNow — what is known since Census 2011 (People page): our own 2026
// estimate, always called one, or why there is none, and the next census from
// official notices. The estimate is the district's Census 2011 count grown by
// its state's official projection (src/lib/population-projection.ts); it is
// withheld where the district grew far slower than its state.
// Words: page_population.now (en, hi, kn).
"use client";

import { useTranslations } from "next-intl";
import { CalendarDays, Calculator } from "lucide-react";
import { CardGrid, PictureCard, SourcePill } from "@/components/district/ui";
import { useFormat, usePlaceText } from "@/i18n/client";
import { NEXT_CENSUS_SOURCES, STATE_PROJECTION_SOURCE, nextCensusPlan, projectDistrictPopulation } from "@/lib/population-projection";

export default function PopulationNow({
  districtName,
  stateSlug,
  census,
  census2001,
}: {
  districtName: string;
  stateSlug: string;
  /** The district's official Census count. */
  census: { value: number; year: number };
  /** The district's Census 2001 count, used to check the estimate is fair. */
  census2001?: number | null;
}) {
  const t = useTranslations("page_population.now");
  const f = useFormat();
  const place = usePlaceText();

  // The projection is built on the 2011 count only.
  const verdict = census.year === 2011 ? projectDistrictPopulation(census.value, stateSlug, census2001) : null;
  const projection = verdict?.kind === "estimate" ? verdict.projection : null;
  const change = (n: number) => f.number(n / 100, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" });
  const stateName = place.state(stateSlug);
  const plan = nextCensusPlan(stateSlug);

  return (
    <CardGrid cols="repeat(auto-fit, minmax(min(340px, 100%), 1fr))">
      {(projection || verdict?.kind === "unreliable") && (
        <PictureCard icon={Calculator} title={t("estimateTitle")}>
          <p className="ftp-body">
            {projection
              ? t("estimate", { n: f.number(projection.rounded) })
              : verdict?.kind === "unreliable" && t("noEstimate", { name: districtName, change: change(verdict.priorGrowthPct), stateRate: change(verdict.stateTenYearPct) })}
          </p>
          {projection && (
            <details className="ftp-fold">
              <summary>{t("howSummary")}</summary>
              <div className="ftp-fold-body" style={{ display: "grid", gap: 8 }}>
                <p>
                  {t("howBody", {
                    name: districtName,
                    state: stateName,
                    census: f.number(census.value),
                    stateFrom: f.number(projection.state.census2011),
                    stateTo: f.number(projection.state.projected2026),
                    growth: f.number(projection.growthPct / 100, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }),
                  })}
                </p>
                <p>{t("howCaveat")}</p>
                <p>
                  {t("howSource")} <SourcePill label={t("howSourceLink")} href={STATE_PROJECTION_SOURCE.url} />
                </p>
              </div>
            </details>
          )}
        </PictureCard>
      )}
      {/* Official notices only: no guessed days. */}
      <PictureCard icon={CalendarDays} title={t("nextLabel")}>
        <p className="ftp-body">{plan === "advanced" ? t("nextAdvanced", { state: stateName }) : t("nextFeb")}</p>
        <p style={{ marginBottom: -12, display: "flex", flexWrap: "wrap", columnGap: 16 }}>
          {NEXT_CENSUS_SOURCES[plan].map((s) => (
            <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer" className="ftp-link">{s.label}</a>
          ))}
        </p>
      </PictureCard>
    </CardGrid>
  );
}
