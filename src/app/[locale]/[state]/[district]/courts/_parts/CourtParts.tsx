/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Pieces of the courts page (design v7): one bar a row, one icon a court.
//    AgeList       how long the waiting cases have waited, youngest first
//    TookList      how long the cases decided in a year took
//    UnitRow       one court in the list; opens its sheet
//    UnitDetails   everything about one court, inside the sheet
//    ChecksList    NJDG's own counts compared, in sentences
"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { GlyphBarList } from "@/components/graphics/GlyphBarList";
import { DetailList } from "@/components/district/DetailSheet";
import { IconChip } from "@/components/district/ui";
import { Row } from "@/components/services-2/rows";
import { useFormat } from "@/i18n/client";
import { nameKey } from "@/lib/name-key";
import { checkTextKey, mergeChecks, type CourtCheck, type CourtUnitSnapshot } from "@/lib/courts/snapshot";
import { courtIcon } from "./court-icon";

type Bands = NonNullable<CourtUnitSnapshot["age"]>;

/** A court's name in the reader's language: NJDG calls Mandya's courts "Mandya". */
export function useCourtName(): (name: string) => string {
  const t = useTranslations("page_courts");
  return (name) => (t.has(`court.${nameKey(name)}`) ? t(`court.${nameKey(name)}`) : name);
}

/** Five rows: the band, how many cases, their share, and a bar. */
function BandList({ bands, prefix, sub }: { bands: Bands; prefix: "age" | "took"; sub?: (i: number) => string }) {
  const t = useTranslations("page_courts");
  const f = useFormat();
  const total = Math.max(1, bands.reduce((s, n) => s + n, 0));
  return (
    <GlyphBarList
      dense
      rows={bands.map((n, i) => ({
        key: String(i),
        label: t(`${prefix}${i}`),
        sub: sub?.(i),
        value: n,
        display: t("bandValue", { count: f.number(n), pct: f.number(Math.round((n / total) * 100)) }),
      }))}
    />
  );
}

export function AgeList({ bands, split }: { bands: Bands; split?: CourtUnitSnapshot["ageSplit"] }) {
  const t = useTranslations("page_courts");
  const f = useFormat();
  return (
    <BandList
      bands={bands}
      prefix="age"
      sub={split ? (i) => t("tileWaitingSub", { civil: f.number(split.civil[i]), criminal: f.number(split.criminal[i]) }) : undefined}
    />
  );
}

export function TookList({ bands }: { bands: Bands }) {
  return <BandList bands={bands} prefix="took" />;
}

/** One court: its name, how old its cases are, and how many are waiting. `only`: the page above already gives its figures. */
export function UnitRow({ unit, lastYear, only, onOpen }: { unit: CourtUnitSnapshot; lastYear: number | null; only?: boolean; onOpen: () => void }) {
  const t = useTranslations("page_courts");
  const f = useFormat();
  const courtName = useCourtName();
  const isHigh = unit.kind === "high-court";
  const flow = lastYear !== null ? unit.years.find((y) => y.year === lastYear) : undefined;
  const over10 = unit.age ? unit.age[4] : 0;
  const facts = [
    isHigh ? t("cardHighCourt") : null,
    over10 > 0 ? t("cardOld", { count: f.number(over10) }) : null,
    !isHigh && flow && flow.instituted > 0
      ? t("cardPace", { n: f.number((flow.disposed / flow.instituted) * 10, { maximumFractionDigits: 1 }), year: String(flow.year) })
      : null,
  ].filter(Boolean);
  return (
    <Row
      media={<IconChip icon={courtIcon(unit)} size={36} />}
      title={courtName(unit.name)}
      sub={only ? t("sheetSubDistrict") : facts.join(" · ")}
      aside={only ? undefined : t("cardWaiting", { count: f.number(unit.pending.total) })}
      onOpen={onOpen}
    />
  );
}

/** The detail sheet's body for one court. */
export function UnitDetails({ unit, nowYear }: { unit: CourtUnitSnapshot; nowYear: number | null }) {
  const t = useTranslations("page_courts");
  const f = useFormat();
  const num = (n: number | null | undefined) => (n === null || n === undefined ? null : f.number(n));
  const flowOf = (year: number | null) => (year === null ? undefined : unit.years.find((y) => y.year === year));
  const thisYear = flowOf(nowYear);
  const lastYear = flowOf(nowYear === null ? null : nowYear - 1);
  return (
    <>
      <DetailList
        rows={[
          { label: t("tileWaiting"), value: num(unit.pending.total) },
          { label: t("civil"), value: num(unit.pending.civil) },
          { label: t("criminal"), value: num(unit.pending.criminal) },
          { label: t("sheetNewLastMonth"), value: num(unit.lastMonth.instituted?.total) },
          { label: t("tileLastMonth"), value: num(unit.lastMonth.disposed?.total) },
          ...(lastYear
            ? [
                { label: t("sheetNewYear", { year: String(lastYear.year) }), value: num(lastYear.instituted) },
                { label: t("tileDecidedYear", { year: String(lastYear.year) }), value: num(lastYear.disposed) },
              ]
            : []),
          ...(thisYear
            ? [
                { label: t("tileNewSoFar", { year: String(thisYear.year) }), value: num(thisYear.instituted) },
                { label: t("tileDecidedSoFar", { year: String(thisYear.year) }), value: num(thisYear.disposed) },
              ]
            : []),
        ]}
      />
      {unit.age && (
        <section>
          <h3 className="ftp-title" style={{ marginBottom: 8 }}>{t("sheetAge")}</h3>
          <AgeList bands={unit.age} split={unit.ageSplit} />
        </section>
      )}
      <p className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>
        {t("splitHint")}
        {unit.kind === "high-court" && <> {t("sheetHighCourtNote")}</>}
      </p>
    </>
  );
}

/** What was compared before the figures are shown. */
export function ChecksList({ checks, decidedYear }: { checks: CourtCheck[]; decidedYear: number | null }) {
  const t = useTranslations("page_courts");
  const f = useFormat();
  const text = (c: CourtCheck): string => {
    return t(checkTextKey(c), {
      expected: f.number(c.expected),
      found: f.number(c.found),
      gap: f.number(Math.abs(c.expected - c.found)),
      year: String(decidedYear ?? ""),
    });
  };
  return (
    <ul className="ftp-body" style={{ listStyle: "none", margin: "8px 0", padding: 0, display: "grid", gap: 8 }}>
      {mergeChecks(checks).map((c, i) => {
        const Icon = c.ok ? CircleCheck : CircleAlert;
        return (
          <li key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <Icon size={18} aria-hidden style={{ flexShrink: 0, marginTop: 2, color: c.ok ? "var(--ftp-live)" : "var(--ftp-warn)" }} />
            <span>{text(c)}</span>
          </li>
        );
      })}
    </ul>
  );
}
