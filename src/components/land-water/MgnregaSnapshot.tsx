/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The village jobs scheme on the village-council page: the one-line answer
// (useMgnregaAnswer, for the page header), the scheme's old and new name, four
// figures, and the rest under "Show all numbers": two rings for the shares,
// where the money went, small figures with an icon each, and this year so far.
// The header carries the "as on" date and the source.
//
// Data: the NREGA collector's checked snapshot (/api/data/panchayats →
// `snapshot`, from the MGNREGA "At a glance" page), the last FULL financial
// year. That page counts the old scheme only: VB-G RAM G took over on 1 July
// 2026 and counts its own work since then (vbgramg.dord.gov.in), so 2026-27
// here is about three months of work and never the headline.
//
// Counts the source prints in lakh (two decimals, so rounded to 1,000)
// go through lakhDisplay(): "0.00 lakh" reads "fewer than 1,000", never
// "0", and "0.16 lakh" reads "about 16,000". A figure the source left blank is
// left out, never shown as 0. Every word comes from page_gram-panchayat → mgnrega.*.
"use client";

import { Award, CalendarDays, CircleCheckBig, HardHat, IdCard, IndianRupee, UserRound, Users, Wallet, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { CardGrid, Section, StatStrip, StatTile } from "@/components/district/ui";
import { Facts, ShareBar } from "@/components/district/pictures";
import { Ring } from "@/components/district/visuals";
import { useFormat } from "@/i18n/client";
import { countDisplay, lakhDisplay, lastFullYear } from "@/lib/mgnrega-display";
import type { DistrictSnapshot } from "@/scraper/lib/district-snapshot";
import type { NregaSnapshotData } from "@/scraper/lib/nrega";

export type MgnregaData = DistrictSnapshot<NregaSnapshotData>;

/** "2026-2027" → "2026-27". */
function shortFy(fy: string): string {
  const m = /^(\d{4})-(\d{2})(\d{2})$/.exec(fy);
  return m ? `${m[1]}-${m[3]}` : fy;
}

function useMgnregaText() {
  const t = useTranslations("page_gram-panchayat");
  const f = useFormat();
  /** A lakh count as text: "1.92 lakh", "fewer than 1,000", or null (left out). */
  const lakhText = (v: number | null | undefined): string | null => {
    const x = lakhDisplay(v);
    if (x.kind === "none") return null;
    if (x.kind === "fewer") return t("mgnrega.fewer");
    if (x.kind === "about") return t("mgnrega.about", { n: f.number(x.count) });
    return t("mgnrega.lakhCount", { n: f.number(x.lakh, { maximumFractionDigits: 2 }) });
  };
  const countText = (v: number | null | undefined) => {
    const n = countDisplay(v);
    return n === null ? null : f.number(n);
  };
  return { t, f, lakhText, countText };
}

/** How many councils there are, and how much work the scheme gave in the last full year. */
export function useMgnregaAnswer(snapshot: MgnregaData | null, districtName: string): string | null {
  const { t, f, lakhText, countText } = useMgnregaText();
  if (!snapshot) return null;
  const d = snapshot.data;
  const year = lastFullYear(d.years, d.asOf);
  const gps = countText(d.gps);
  const families = year ? lakhText(year.householdsWorkedLakh) : null;
  return [
    gps ? t("mgnrega.answerCouncils", { district: districtName, gps }) : null,
    year && families && year.avgDaysPerHousehold !== null
      ? t("mgnrega.answerWork", { fy: shortFy(year.fy), families, days: f.number(Math.round(year.avgDaysPerHousehold)) })
      : t("mgnrega.answerNoYear"),
  ].filter(Boolean).join(" ");
}

/** "Why does it matter?": the law's promise beside what a family got. */
export function useMgnregaWhy(snapshot: MgnregaData | null): { q: string; a: string } | null {
  const { t, f } = useMgnregaText();
  const year = snapshot ? lastFullYear(snapshot.data.years, snapshot.data.asOf) : null;
  if (!year || year.avgDaysPerHousehold === null) return null;
  return { q: t("mgnrega.whyQ"), a: t("mgnrega.whyA", { fy: shortFy(year.fy), days: f.number(Math.round(year.avgDaysPerHousehold)) }) };
}

export default function MgnregaSnapshot({
  snapshot,
  money,
}: {
  snapshot: MgnregaData;
  /** Whole rupees → "₹12.3 lakh" / "₹1.2 crore" (from the page). */
  money: (rupees: number) => string;
}) {
  const { t, f, lakhText, countText } = useMgnregaText();
  const d = snapshot.data;
  const year = lastFullYear(d.years, d.asOf);
  if (!year) return null;
  // The year still running, when it is not the one shown.
  const running = d.years[0] !== year ? d.years[0] : null;
  const runningFamilies = running ? lakhText(running.householdsWorkedLakh) : null;
  const pct = (v: number | null | undefined) => (v === null || v === undefined ? null : f.number(v / 100, { style: "percent", maximumFractionDigits: 1 }));
  const tiles = [
    { icon: Users, label: t("mgnrega.tileFamilies"), value: lakhText(year.householdsWorkedLakh) },
    { icon: CalendarDays, label: t("mgnrega.rowAvgDays"), value: year.avgDaysPerHousehold === null ? null : f.number(year.avgDaysPerHousehold, { maximumFractionDigits: 1 }) },
    { icon: Wallet, label: t("mgnrega.rowWage"), value: year.avgWagePerDayRupees === null ? null : t("mgnrega.rupees", { n: f.number(Math.round(year.avgWagePerDayRupees)) }) },
    { icon: IndianRupee, label: t("mgnrega.tileSpent"), value: year.totalExpenditureRupees === null ? null : money(year.totalExpenditureRupees) },
  ].filter((x): x is { icon: LucideIcon; label: string; value: string } => x.value !== null);

  // Shares of a whole: a ring each.
  const rings = [
    { label: t("mgnrega.rowWomen"), value: year.womenPersondaysPct },
    { label: t("mgnrega.rowPaidOnTime"), value: year.paymentsWithin15DaysPct },
  ].filter((x): x is { label: string; value: number } => x.value !== null && x.value !== undefined);

  // Where the money went: wages, materials and skilled work, running costs.
  const money3 = [
    { key: "wages", label: t("mgnrega.moneyWages"), value: year.wagesRupees, tone: "main" as const },
    { key: "material", label: t("mgnrega.moneyMaterial"), value: year.materialSkilledRupees, tone: "light" as const },
    { key: "admin", label: t("mgnrega.moneyAdmin"), value: year.adminExpenditureRupees, tone: "stopped" as const },
  ].filter((x): x is typeof x & { value: number } => x.value !== null).map((x) => ({ ...x, text: money(x.value) }));

  return (
    <Section title={t("mgnrega.title", { fy: shortFy(year.fy) })}>
      <p className="ftp-body" style={{ margin: "0 0 12px" }}>{t("mgnrega.newName")}</p>
      {tiles.length > 0 && (
        <StatStrip>
          {tiles.map((x) => <StatTile key={x.label} icon={x.icon} label={x.label} value={x.value} />)}
        </StatStrip>
      )}
      <details className="ftp-fold" style={{ marginTop: 12 }}>
        <summary>{t("mgnrega.showAll")}</summary>
        <div style={{ display: "grid", gap: 20, padding: "4px 16px 16px" }}>
          {rings.length > 0 && (
            <CardGrid cols="repeat(auto-fit, minmax(min(240px, 100%), 1fr))">
              {rings.map((x) => <Ring key={x.label} beside size={88} pct={x.value} text={pct(x.value) ?? undefined} label={x.label} />)}
            </CardGrid>
          )}
          {money3.length === 3 && (
            <div style={{ display: "grid", gap: 8 }}>
              <h3 className="ftp-title">{t("mgnrega.moneyTitle")}</h3>
              <ShareBar label={t("mgnrega.moneyTitle")} parts={money3} />
            </div>
          )}
          <Facts
            rows={[
              { icon: UserRound, label: t("mgnrega.rowIndividuals"), value: lakhText(year.individualsWorkedLakh) },
              { icon: Award, label: t("mgnrega.row100Days"), value: countText(year.households100Days) },
              { icon: CircleCheckBig, label: t("mgnrega.rowCompleted"), value: countText(year.completedWorks) },
              { icon: IdCard, label: t("mgnrega.rowJobCards"), value: lakhText(d.jobCardsIssuedLakh) },
              { icon: HardHat, label: t("mgnrega.rowActiveWorkers"), value: lakhText(d.activeWorkersLakh) },
            ]}
          />
          {running && runningFamilies && running.avgDaysPerHousehold !== null && (
            <p className="ftp-body">{t("mgnrega.thisYear", { fy: shortFy(running.fy), families: runningFamilies, days: f.number(Math.round(running.avgDaysPerHousehold)) })}</p>
          )}
        </div>
      </details>
    </Section>
  );
}
