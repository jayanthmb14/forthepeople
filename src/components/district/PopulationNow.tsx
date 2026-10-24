/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// ═══════════════════════════════════════════════════════════════════════
//  PopulationNow — "how many people live here", official and projected
//  (People page)
// ═══════════════════════════════════════════════════════════════════════
//  One white card, two quiet panels side by side (stacked on a phone):
//    1. "Official (Census 2011)" — the Census count, with its reference day.
//    2. "Projected (2026)" — OUR estimate, always labelled "Estimate": the
//       district's Census 2011 count grown by its state's official projected
//       growth (src/lib/population-projection.ts). Shown only for states
//       with a verified projection, and only where the district's own 2001–2011
//       growth was close enough to its state's; otherwise a line says why there
//       is no estimate. Never presented as an official figure.
//  Under the panels: a "How this estimate is made" disclosure (numbers,
//  caveat, source link) and a "Next census" line from official notices.
//
//  Text: "page_population" namespace, `now.*` (en / hi / kn).
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CalendarClock, ChevronDown, ChevronRight } from "lucide-react";
import { AsOfText, Card, Pill, SourcePill } from "@/components/district/ui";
import { useFormat, usePlaceText } from "@/i18n/client";
import {
  NEXT_CENSUS_SOURCES,
  STATE_PROJECTION_SOURCE,
  nextCensusPlan,
  projectDistrictPopulation,
} from "@/lib/population-projection";

const LABEL: React.CSSProperties = { margin: 0, fontSize: 13, lineHeight: "18px", fontWeight: 600, color: "var(--ftp-text-2)" };
const SUB: React.CSSProperties = { margin: "6px 0 0", fontSize: 13, lineHeight: "20px", color: "var(--ftp-text-2)" };

export default function PopulationNow({
  districtName,
  stateSlug,
  census,
  census2001,
}: {
  districtName: string;
  stateSlug: string;
  /** The district's official Census count (2011) and where it came from. */
  census: { value: number; year: number; sourceLabel: string; sourceHref?: string };
  /** The district's Census 2001 count, used to check the estimate is fair. */
  census2001?: number | null;
}) {
  const t = useTranslations("page_population");
  const f = useFormat();
  const place = usePlaceText();

  // The projection is built on the 2011 count only.
  const verdict = census.year === 2011 ? projectDistrictPopulation(census.value, stateSlug, census2001) : null;
  const projection = verdict?.kind === "estimate" ? verdict.projection : null;
  const pctOf = (n: number) => f.number(n / 100, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: "exceptZero" });
  const stateName = place.state(stateSlug);
  const plan = nextCensusPlan(stateSlug);
  const [howOpen, setHowOpen] = useState(false);

  return (
    <Card padding={18} as="section" aria-label={t("now.title", { name: districtName })} style={{ marginBottom: 16 }}>
      <p className="ftp-display" style={{ margin: "0 0 12px", fontSize: 16, lineHeight: "22px", fontWeight: 650, color: "var(--ftp-text)" }}>
        {t("now.title", { name: districtName })}
      </p>

      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(min(260px, 100%), 1fr))" }}>
        {/* Official: the Census count. */}
        <div className="ftp-card" style={{ padding: "14px 16px", minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <p style={LABEL}>{t("now.officialLabel")}</p>
            <Pill tone="brand">{t("now.officialBadge")}</Pill>
          </div>
          <p className="ftp-stat-value" style={{ margin: "6px 0 0", color: "var(--hue-deep)" }}>
            {f.number(census.value)}
          </p>
          <p style={SUB}>{t("now.officialSub")}</p>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap", minWidth: 0 }}>
            <AsOfText period={t("censusYear", { year: String(census.year) })} />
            <SourcePill label={census.sourceLabel} href={census.sourceHref} />
          </div>
        </div>

        {/* Projected: our estimate, never called official. */}
        {projection && (
          <div className="ftp-card" style={{ padding: "14px 16px", minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <p style={LABEL}>{t("now.projectedLabel")}</p>
              <Pill tone="neutral">{t("now.projectedBadge")}</Pill>
            </div>
            <p className="ftp-stat-value" style={{ margin: "6px 0 0", color: "var(--hue-deep)" }}>
              {t("now.projectedValue", { n: f.number(projection.rounded) })}
            </p>
            <p style={SUB}>{t("now.projectedSub")}</p>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap", minWidth: 0 }}>
              <AsOfText period={t("now.projectedPeriod")} prefix="" />
              <SourcePill label={STATE_PROJECTION_SOURCE.publisher.split(",")[0]} href={STATE_PROJECTION_SOURCE.url} />
            </div>
          </div>
        )}
      </div>

      {verdict?.kind === "unreliable" && (
        <p style={{ margin: "12px 0 0", fontSize: 13, lineHeight: "20px", color: "var(--ftp-text-2)" }}>
          {t("now.noEstimate", {
            name: districtName,
            change: pctOf(verdict.priorGrowthPct),
            stateRate: pctOf(verdict.stateTenYearPct),
          })}
        </p>
      )}

      {projection && (
        <div style={{ marginTop: 12 }}>
          <button
            type="button"
            onClick={() => setHowOpen((v) => !v)}
            aria-expanded={howOpen}
            aria-controls="pop-how"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              minHeight: 32,
              padding: 0,
              border: 0,
              background: "none",
              cursor: "pointer",
              font: "inherit",
              fontSize: 14,
              fontWeight: 600,
              color: "var(--hue-deep)",
            }}
          >
            {howOpen ? <ChevronDown size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
            {t("now.howSummary")}
          </button>
          {howOpen && (
            <div id="pop-how" style={{ display: "grid", gap: 8, paddingTop: 4, fontSize: 14, lineHeight: "21px", color: "var(--ftp-text)" }}>
              <p style={{ margin: 0 }}>
                {t("now.howBody", {
                  name: districtName,
                  state: stateName,
                  census: f.number(census.value),
                  stateFrom: f.number(projection.state.census2011),
                  stateTo: f.number(projection.state.projected2026),
                  growth: f.number(projection.growthPct / 100, { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }),
                })}
              </p>
              <p style={{ margin: 0, color: "var(--ftp-text-2)" }}>{t("now.howCaveat")}</p>
              <p style={{ margin: 0, color: "var(--ftp-text-2)", fontSize: 13, lineHeight: "20px" }}>
                {t("now.howSource")}{" "}
                <a href={STATE_PROJECTION_SOURCE.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--hue-deep)", fontWeight: 600 }}>
                  {t("now.howSourceLink")}
                </a>
              </p>
            </div>
          )}
        </div>
      )}

      {/* Next census: official notices only (no guessed days). */}
      <div
        className="ftp-card"
        style={{ marginTop: 12, padding: "12px 14px", display: "flex", gap: 10, alignItems: "flex-start", minWidth: 0 }}
      >
        <span className="ftp-icon-chip" aria-hidden style={{ width: 28, height: 28, borderRadius: 8, flexShrink: 0 }}>
          <CalendarClock size={15} />
        </span>
        <div style={{ minWidth: 0, fontSize: 14, lineHeight: "21px", color: "var(--ftp-text)" }}>
          <p style={{ margin: 0 }}>
            <strong>{t("now.nextLabel")}: </strong>
            {plan === "advanced" ? t("now.nextAdvanced", { state: stateName }) : t("now.nextFeb")}
          </p>
          <p style={{ margin: "2px 0 0", fontSize: 13, lineHeight: "20px", color: "var(--ftp-text-2)" }}>{t("now.nextAfter")}</p>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, lineHeight: "16px", color: "var(--ftp-text-2)" }}>{t("now.nextSources")}:</span>
            {NEXT_CENSUS_SOURCES[plan].map((s) => (
              <SourcePill key={s.href} label={s.label} href={s.href} />
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
