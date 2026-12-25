/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The district's MGNREGA figures on the village-council page: the one-line
// answer (useMgnregaAnswer, for the page header), four figures, two rings for
// the shares, and the rest as small figures with an icon each. The header carries the "as on" date and the source.
//
// Data: the NREGA collector's checked snapshot (/api/data/panchayats →
// `snapshot`, from the MGNREGA "At a glance" page), newest financial year.
//
// Counts the source prints in lakh (two decimals, so rounded to 1,000)
// go through lakhDisplay(): "0.00 lakh" reads "fewer than 1,000", never
// "0", and "0.16 lakh" reads "about 16,000". A figure the source left blank is
// left out, never shown as 0. Every word comes from page_gram-panchayat → mgnrega.*.
"use client";

import { Award, CalendarDays, CircleCheckBig, HandCoins, HardHat, IdCard, IndianRupee, UserRound, Users, Wallet, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Card, CardGrid, Section, StatStrip, StatTile } from "@/components/district/ui";
import { Facts } from "@/components/district/pictures";
import { Ring } from "@/components/district/visuals";
import { useFormat } from "@/i18n/client";
import { countDisplay, lakhDisplay } from "@/lib/mgnrega-display";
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

/** How many councils there are, and how much work the scheme gave this year. */
export function useMgnregaAnswer(snapshot: MgnregaData | null, districtName: string): string | null {
  const { t, lakhText, countText } = useMgnregaText();
  if (!snapshot) return null;
  const d = snapshot.data;
  const year = d.years[0] ?? null;
  const gps = countText(d.gps);
  const blocks = countText(d.blocks);
  const days = year ? lakhText(year.persondaysLakh) : null;
  return [
    gps && blocks ? t("mgnrega.answerCouncils", { district: districtName, gps, blocks }) : null,
    year && days ? t("mgnrega.answerDays", { fy: shortFy(year.fy), days }) : t("mgnrega.answerNoYear"),
  ].filter(Boolean).join(" ");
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
  const year = d.years[0] ?? null;
  if (!year) return null;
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

  return (
    <Section title={t("mgnrega.title", { fy: shortFy(year.fy) })}>
      {tiles.length > 0 && (
        <StatStrip>
          {tiles.map((x) => <StatTile key={x.label} icon={x.icon} label={x.label} value={x.value} />)}
        </StatStrip>
      )}
      {rings.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <CardGrid cols="repeat(auto-fit, minmax(min(240px, 100%), 1fr))">
            {rings.map((x) => (
              <Card key={x.label}>
                <Ring beside size={88} pct={x.value} text={pct(x.value) ?? undefined} label={x.label} />
              </Card>
            ))}
          </CardGrid>
        </div>
      )}
      <Card style={{ marginTop: 12 }}>
        <Facts
          rows={[
            { icon: UserRound, label: t("mgnrega.rowIndividuals"), value: lakhText(year.individualsWorkedLakh) },
            { icon: Award, label: t("mgnrega.row100Days"), value: countText(year.households100Days) },
            { icon: HandCoins, label: t("mgnrega.rowWages"), value: year.wagesRupees === null ? null : money(year.wagesRupees) },
            { icon: CircleCheckBig, label: t("mgnrega.rowCompleted"), value: countText(year.completedWorks) },
            { icon: IdCard, label: t("mgnrega.rowJobCards"), value: lakhText(d.jobCardsIssuedLakh) },
            { icon: HardHat, label: t("mgnrega.rowActiveWorkers"), value: lakhText(d.activeWorkersLakh) },
          ]}
        />
      </Card>
    </Section>
  );
}
