/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Courts (design v7): "How many cases are waiting in my district's courts,
// how long have they waited, and are the courts keeping up?"
//
//    PageHeader (the answer, the date NJDG was read) → 4 figures → notes on
//    unusual jumps and missing courts → find your own case → came in against
//    decided, how old the waiting cases are → why cases wait → more charts
//    (closed) → the courts (and the state's High Court, never added in).
//
//  Data: /api/data/court-pendency — the NJDG snapshot written twice a day
//  by /api/cron/scrape-courts (src/lib/courts/*). When the snapshot is
//  missing, this year's CourtStat rows from the same collector. The old
//  hand-seeded CourtStat rows (no source, round numbers) are never shown.
//  Every figure is NJDG's own; the page adds units together and works out
//  shares, nothing else. Parts that failed NJDG's cross-checks are not
//  shown (src/lib/courts/snapshot.ts).
//  Words: src/dictionaries/<locale>/page_courts.json.
"use client";

import { use, useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle, BarChart3, CalendarClock, ExternalLink, FilePlus2, Gavel, Hourglass, Info, Scale, Timer,
} from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import AIInsightCard from "@/components/common/AIInsightCard";
import {
  ModulePage, PageHeader, StatStrip, StatTile, Section, LoadingShell, ErrorBlock, EmptyState,
  PrimaryButton, ToolbarButton, useShowAll,
} from "@/components/district/ui";
import { ChartCard, CompareBars, HowItWorks, CHART_MUTED } from "@/components/district/visuals";
import { PairBars } from "@/components/district/drawings";
import { CalmNote } from "@/components/district/calm-parts";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import { DetailSheet } from "@/components/district/DetailSheet";
import { Rows } from "@/components/services-2/rows";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { downloadCSV } from "@/lib/csv";
import { istYear, summarise } from "@/lib/courts/snapshot";
import { NJDG_DISTRICT_BASE, njdgUnitsFor, njdgUnitUrl } from "@/lib/courts/sources";
import { useCourtPendency } from "./_parts/data";
import { courtIcon } from "./_parts/court-icon";
import css from "./courts.module.css";
import { AgeList, ChecksList, TookList, UnitDetails, UnitRow, useCourtName } from "./_parts/CourtParts";

const ECOURTS = "https://services.ecourts.gov.in/";
/** NJDG refreshes daily; older than this and the header says how old. */
const MAX_AGE_DAYS = 3;
/** "Far above the usual": last month's new cases vs last year's monthly average. */
const UNUSUAL_MONTH = 3;
/** "Far more": this year so far vs the whole of last year. */
const UNUSUAL_YEAR = 1.5;
const HIGH_COURT = "__high-court";

function CourtsPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_courts");
  const courtName = useCourtName();
  const f = useFormat();
  const mt = useModuleText();
  const districtName = useDistrictName(state, district);
  const { data, isLoading, error } = useCourtPendency(district, state);
  const [open, setOpen] = useState<string | null>(null);
  // Stable, so the sheet's focus handling does not re-run on every render.
  const closeSheet = useCallback(() => setOpen(null), []);
  const num = (n: number) => f.number(n);

  const payload = data?.data;
  const snap = payload?.snapshot ?? null;
  const summary = useMemo(() => (snap ? summarise(snap.units, snap.fetchedAt) : null), [snap]);
  const rows = payload?.rows ?? [];
  const units = snap?.units ?? [];
  const hc = snap?.highCourt ?? null;

  // Where a citizen checks these figures on NJDG.
  const mapped = njdgUnitsFor(district);
  const njdgHref = mapped.length > 0 ? njdgUnitUrl(mapped[0]) : NJDG_DISTRICT_BASE;
  const source = { label: t("sourceName"), href: njdgHref };

  // Fallback (no snapshot): this year's CourtStat rows from the collector.
  const fbYear = rows.length > 0 ? Math.max(...rows.map((r) => r.year)) : null;
  const fbRows = rows.filter((r) => r.year === fbYear);
  const fbRead = fbRows.map((r) => r.readOn).filter((d): d is string => Boolean(d)).sort().at(-1) ?? null;

  const asOf = snap?.fetchedAt ?? fbRead ?? undefined;
  const loaded = !isLoading && !error && payload !== undefined;

  // Plain-words figures.
  const pending = summary?.pending.total ?? 0;
  const lastYear = summary?.lastFullYear ?? null;
  const thisYear = summary?.thisYear ?? null;
  const usualMonth = lastYear ? lastYear.instituted / 12 : null;
  const unusualMonth =
    summary?.lastMonth.instituted != null && usualMonth && usualMonth > 0 && summary.lastMonth.instituted > UNUSUAL_MONTH * usualMonth;
  const unusualYear = thisYear && lastYear && lastYear.instituted > 0 && thisYear.instituted > UNUSUAL_YEAR * lastYear.instituted;
  const nowYear = snap ? istYear(snap.fetchedAt) : null;

  const trend = (summary?.years ?? []).map((y) => ({
    label: y.year === nowYear ? t("yearSoFar", { year: String(y.year) }) : String(y.year),
    filed: y.instituted,
    disposed: y.disposed,
  }));

  const pace = lastYear ? (lastYear.disposed - lastYear.instituted) / Math.max(lastYear.instituted, 1) : 0;
  const paceKey = Math.abs(pace) < 0.02 ? "Even" : pace > 0 ? "Down" : "Up";
  const fbPending = fbRows.reduce((s, r) => s + r.pending, 0);
  const waiting = summary ? pending : fbPending;
  const monthNew = summary?.lastMonth.instituted ?? null;
  const monthDone = summary?.lastMonth.disposed ?? null;
  // A month with an odd jump has its own note below.
  const monthKey = monthNew === null || monthDone === null || unusualMonth ? null : monthDone < monthNew ? "fewer" : monthDone > monthNew ? "more" : "same";
  const answer =
    waiting === 0
      ? undefined
      : [
          t("answerWaiting", { pending: num(waiting), district: districtName }),
          lastYear ? t(`answer${paceKey}`, { year: String(lastYear.year) }) : null,
          monthKey ? t("answerMonth", { dir: monthKey }) : null,
          summary?.olderThan5 ? t("answerOld", { n: Math.round((summary.olderThan5 / Math.max(pending, 1)) * 100) }) : null,
        ].filter(Boolean).join(" ");

  const openUnit = open === HIGH_COURT ? hc : units.find((u) => u.name === open) ?? null;

  const { rows: unitRows, button: moreUnits } = useShowAll(units, 8);

  const checkCase = (
    <ToolbarButton icon={ExternalLink} href={ECOURTS} external>
      {t("checkCase")}
    </ToolbarButton>
  );

  const readDate = (iso: string) => f.date(iso, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const readTime = (iso: string) => f.time(iso, { hour: "numeric", minute: "2-digit" });

  const findCase = (
    <Section title={t("findTitle")}>
      <HowItWorks
        steps={[
          { title: t("find1"), body: t("find1Body") },
          { title: t("find2"), body: t("find2Body") },
          { title: t("find3"), body: t("find3Body") },
        ]}
      />
      <div style={{ marginTop: 16 }}>
        <PrimaryButton icon={ExternalLink} href={ECOURTS} external>
          {t("checkCase")}
        </PrimaryButton>
      </div>
    </Section>
  );

  return (
    <ModulePage>
      <PageHeader
        title={mt.label("courts")}
        description={answer}
        freshness={asOf ? { asOf, maxAgeDays: MAX_AGE_DAYS } : undefined}
        source={asOf ? source : undefined}
      />

      {isLoading && <LoadingShell rows={3} />}
      {error && <ErrorBlock />}

      {/* Nothing to show: say why, and where to look now. */}
      {loaded && !summary && fbRows.length === 0 && (
        <EmptyState
          title={t(payload?.covered ? "notReadTitle" : "notCoveredTitle", { district: districtName })}
          body={t(payload?.covered ? "notReadBody" : "notCoveredBody")}
          action={
            <PrimaryButton icon={ExternalLink} href={njdgHref} external>
              {t("openNjdg")}
            </PrimaryButton>
          }
        />
      )}

      {/* Fallback: only this year's totals (the snapshot will be back after the next check). */}
      {loaded && !summary && fbRows.length > 0 && fbYear !== null && (
        <>
          <StatStrip>
            <StatTile icon={Hourglass} label={t("tileWaiting")} value={num(fbPending)} />
            <StatTile icon={FilePlus2} label={t("tileNewSoFar", { year: String(fbYear) })} value={num(fbRows.reduce((s, r) => s + r.filed, 0))} />
            <StatTile icon={Gavel} label={t("tileDecidedSoFar", { year: String(fbYear) })} value={num(fbRows.reduce((s, r) => s + r.disposed, 0))} />
          </StatStrip>
          <CalmNote tone="quiet" icon={Info} style={{ marginTop: 12 }}>{t("fallbackNote")}</CalmNote>
        </>
      )}

      {loaded && summary && snap && (
        <>
          <StatStrip>
            <StatTile
              icon={Hourglass}
              label={t("tileWaiting")}
              value={num(pending)}
              sub={t("tileWaitingSub", { civil: num(summary.pending.civil), criminal: num(summary.pending.criminal) })}
            />
            {summary.olderThan5 !== null && (
              <StatTile
                icon={CalendarClock}
                label={t("tileOld")}
                value={num(summary.olderThan5)}
                sub={t("tileOldSub", { pct: num(Math.round((summary.olderThan5 / Math.max(pending, 1)) * 100)) })}
              />
            )}
            {summary.lastMonth.instituted !== null && (
              <StatTile icon={FilePlus2} label={t("sheetNewLastMonth")} value={num(summary.lastMonth.instituted)} />
            )}
            {summary.lastMonth.disposed !== null && (
              <StatTile icon={Gavel} label={t("tileLastMonth")} value={num(summary.lastMonth.disposed)} />
            )}
          </StatStrip>

          {(unusualMonth || unusualYear || snap.missing.length > 0) && (
            <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
              {unusualMonth && lastYear && usualMonth && (
                <CalmNote tone="warn" icon={AlertTriangle}>
                  {t("unusualMonth", {
                    count: num(summary.lastMonth.instituted ?? 0),
                    usual: num(Math.round(usualMonth)),
                    year: String(lastYear.year),
                  })}
                </CalmNote>
              )}
              {unusualYear && thisYear && lastYear && (
                <CalmNote tone="warn" icon={AlertTriangle}>
                  {t("unusualYear", { count: num(thisYear.instituted), year: String(lastYear.year), last: num(lastYear.instituted) })}
                </CalmNote>
              )}
              {snap.missing.length > 0 && (
                <CalmNote tone="quiet" icon={Info}>
                  {t("missingNote", { courts: snap.missing.map(courtName).join(", ") })}
                </CalmNote>
              )}
            </div>
          )}

          {findCase}

          {(summary.age || lastYear) && (
            // Two columns that fill from the top, so cards of different height leave no holes.
            <div className={css.columns} style={{ marginTop: 24 }}>
              {/* Last full year: did the courts keep up with what came in? */}
              {lastYear && (
                <ChartCard
                  icon={Scale}
                  title={t("flowTitle")}
                >
                  <CompareBars
                    label={t("flowTitle")}
                    rows={[
                      { label: t("sheetNewYear", { year: String(lastYear.year) }), value: lastYear.instituted, text: num(lastYear.instituted), light: true },
                      { label: t("tileDecidedYear", { year: String(lastYear.year) }), value: lastYear.disposed, text: num(lastYear.disposed), light: false },
                    ]}
                  />
                </ChartCard>
              )}
              {summary.age && (
                <ChartCard
                  icon={Hourglass}
                  title={t("ageTitle")}
                  simple={
                    summary.ageLong
                      ? summary.ageLong.over20 > 0
                        ? t("ageLong", { over20: num(summary.ageLong.over20), over30: num(summary.ageLong.over30) })
                        : t("ageLongNone")
                      : undefined
                  }
                >
                  <AgeList bands={summary.age} />
                </ChartCard>
              )}
            </div>
          )}

          {lastYear && summary.perTenLastYear !== null && (
            <TopicWhy
              locale={locale}
              state={state}
              district={district}
              why={{
                q: t("why.q"),
                a: [
                  t("why.a", { dir: paceKey }),
                  t("yearsPerTen", { year: String(lastYear.year), n: f.number(summary.perTenLastYear, { maximumFractionDigits: 1 }) }),
                  summary.yearsToClear !== null ? t("yearsClear", { years: f.number(summary.yearsToClear, { maximumFractionDigits: 1 }) }) : null,
                ].filter(Boolean).join(" "),
              }}
            />
          )}

          {(summary.decided || trend.length > 1) && (
            <details className="ftp-fold" style={{ marginTop: 24 }}>
              <summary>{t("moreCharts")}</summary>
              <div className={css.columns} style={{ padding: "0 16px 4px" }}>
                {summary.decided && (
                  <ChartCard
                    icon={Timer}
                    title={t("tookTitle")}
                    simple={t("tookSimple", { year: String(summary.decided.year) })}
                  >
                    <TookList bands={summary.decided.took} />
                  </ChartCard>
                )}
                {trend.length > 1 && (
                <ChartCard
                  icon={BarChart3}
                  title={t("yearsTitle")}
                  onCsv={() => downloadCSV(trend.map((r) => ({ year: r.label, filed: r.filed, disposed: r.disposed })), `${district}-court-cases.csv`)}
                  legend={[
                    { label: t("legendFiled"), swatch: CHART_MUTED },
                    { label: t("legendDisposed"), swatch: "var(--hue)" },
                  ]}
                  table={trend.map((r) => ({ label: r.label, value: t("yearsTableValue", { filed: num(r.filed), disposed: num(r.disposed) }) }))}
                >
                  <PairBars
                    data={trend}
                    bars={[
                      { key: "filed", name: t("legendFiled"), fill: CHART_MUTED },
                      { key: "disposed", name: t("legendDisposed"), fill: "var(--hue)" },
                    ]}
                    axisValue={num}
                    value={num}
                    yWidth={64}
                  />
                </ChartCard>
                )}
              </div>
            </details>
          )}

          {/* Every NJDG unit of the district, then the state's High Court. */}
          <Section title={t("courtsTitle")}>
            <Rows label={t("courtsTitle")}>
              {unitRows.map((u) => (
                <UnitRow key={u.name} unit={u} only={units.length === 1} lastYear={lastYear?.year ?? null} onOpen={() => setOpen(u.name)} />
              ))}
              {hc && <UnitRow unit={hc} lastYear={null} onOpen={() => setOpen(HIGH_COURT)} />}
            </Rows>
            {moreUnits}
            {(hc || units.length === 1) && (
              <p className="ftp-body ftp-prose" style={{ marginTop: 12, color: "var(--ftp-text-2)" }}>
                {[units.length === 1 ? t("courtsOneHint", { district: districtName }) : null, hc ? t("highCourtHint") : null].filter(Boolean).join(" ")}
              </p>
            )}
            <details className="ftp-fold">
              <summary>{t("checksTitle")}</summary>
              <div className="ftp-fold-body">
              <p className="ftp-body">{t("checksLead")}</p>
              <ChecksList checks={summary.checks} decidedYear={summary.decided?.year ?? lastYear?.year ?? null} />
              <p suppressHydrationWarning className="ftp-body" style={{ color: "var(--ftp-text-2)" }}>
                {t("readOn", { date: readDate(snap.fetchedAt), time: readTime(snap.fetchedAt) })}
                {snap.highCourtFetchedAt && Math.abs(Date.parse(snap.highCourtFetchedAt) - Date.parse(snap.fetchedAt)) > 30 * 60_000 && (
                  <> {t("readOnHighCourt", { date: readDate(snap.highCourtFetchedAt), time: readTime(snap.highCourtFetchedAt) })}</>
                )}
              </p>
              </div>
            </details>
          </Section>
        </>
      )}

      {loaded && !(summary && snap) && findCase}

      <TopicNext locale={locale} state={state} district={district} topic="courts" />

      <AIInsightCard module="courts" district={district} />

      <PageActions locale={locale} district={district} moduleSlug="courts" shareText={answer} />

      {/* Everything about one court. */}
      <DetailSheet
        open={openUnit !== null}
        onClose={closeSheet}
        icon={openUnit ? courtIcon(openUnit) : undefined}
        title={openUnit ? courtName(openUnit.name) : ""}
        subtitle={openUnit ? t(openUnit.kind === "high-court" ? "sheetSubHigh" : "sheetSubDistrict") : undefined}
        footer={
          openUnit ? (
            <>
              <PrimaryButton icon={ExternalLink} href={openUnit.url} external>
                {t("openNjdg")}
              </PrimaryButton>
              {checkCase}
            </>
          ) : undefined
        }
      >
        {openUnit && <UnitDetails unit={openUnit} nowYear={nowYear} />}
      </DetailSheet>
    </ModulePage>
  );
}

export default function CourtsPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("courts")}>
      <CourtsPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
