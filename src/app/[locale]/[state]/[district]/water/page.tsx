/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Dams & rivers — how much water the dams of a district hold.
//
//   header   the answer: how full the dam that changed most is, how full it
//            was, all dams together, and the day of the reading
//   dams     one card per dam (fullest first): a tank filled as the dam is,
//            what flows in and out; a press opens every figure
//   why      that dam goes up or down: its own flows in and out, nothing else
//   canals   release dates, coming up first, when the department lists any
//   chart    storage over time, from two days of readings on
//
// The date is said once, in the header (amber after the dams' max age); a
// dam read on another day says its own. How full a dam is comes from its two
// storage figures (fillPct), the same number everywhere. Names are data: the
// local-script name leads when it is in the reader's language. Words come
// from "page_water". Data: useWater() (newest readings and canal releases)
// and /api/data/dam-history (every stored reading).
"use client";

import { use, useMemo, useState } from "react";
import type React from "react";
import { CalendarDays, LineChart, Waves } from "lucide-react";
import { useTranslations } from "next-intl";
import { useWater } from "@/hooks/useRealtimeData";
import type { CanalRelease, DamReading } from "@/hooks/useRealtimeData";
import { useSourceName } from "@/hooks/useSourceName";
import { useDistrictData } from "@/hooks/useDistrictData";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { CardGrid, IconChip, ModulePage, PageHeader, Section, LoadingShell, ErrorBlock, useShowAll } from "@/components/district/ui";
import { ChartCard } from "@/components/district/visuals";
import { TimeLines } from "@/components/district/drawings";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { useClientNow } from "@/components/district/page-kit";
import AIInsightCard from "@/components/common/AIInsightCard";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import NotCollected, { useNotCollected } from "@/components/district/NotCollected";
import PageEnd from "@/components/services-1/PageEnd";
import { Row, Rows } from "@/components/services-2/rows";
import { DamCard } from "@/components/land-water/DamCard";
import { DamSheet } from "@/components/land-water/DamSheet";
import { damTrend, fillPct, flowState, litresPerSecond, sameDam, shownDamName, together } from "@/components/land-water/dam-data";
import { namePair } from "@/components/land-water/visuals";
import { downloadCSV } from "@/lib/csv";
import { maxAgeHoursOf } from "@/lib/constants/dataset-collection";
import { getStateConfig } from "@/lib/constants/state-config";
import { getDamConfig } from "@/lib/constants/dam-config";

/** Dam readings older than this are not current (src/lib/constants/dataset-collection.ts). */
const MAX_AGE_DAYS = (maxAgeHoursOf("dams") ?? 72) / 24;

/** One line per dam: the first in the chart colour, the others apart by shade and by dash. */
const LINES = [{ stroke: "var(--hue)" }, { stroke: "var(--ftp-text-2)", strokeDasharray: "6 3" }, { stroke: "var(--ftp-text)", strokeDasharray: "2 3" }];

const num = (chunks: React.ReactNode) => <strong className="ftp-num">{chunks}</strong>;

/** A stored reading as every part of this page shows it: one name and one rounded per cent. */
const shownReading = (d: DamReading, locale: string): DamReading => ({ ...d, ...shownDamName(d, locale), storagePct: fillPct(d) });

/** The day in India as "YYYY-MM-DD" (canal dates are calendar days). */
const dayIST = (now: number) => new Date(now + 330 * 60_000).toISOString().slice(0, 10);
const canalDay = (c: CanalRelease) => c.scheduledDate.slice(0, 10);

function WaterPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_water");
  const sourceName = useSourceName();
  const f = useFormat();
  const mt = useModuleText();
  const districtName = useDistrictName(state, district);
  const { missing, why } = useNotCollected("water", state, district);
  const sc = getStateConfig(state, district);
  const portal = sc?.waterPortalUrl ? { name: sc.waterPortalName, href: sc.waterPortalUrl } : null;
  const { data, isLoading, error } = useWater(district, state);
  const { data: historyData } = useDistrictData<DamReading[]>("dam-history", district, state);
  const [openDam, setOpenDam] = useState<string | null>(null);
  const now = useClientNow();

  const pct = (n: number) => f.number(n / 100, { style: "percent", maximumFractionDigits: 0 });
  const shortDay = (iso: string) => f.date(iso, { day: "numeric", month: "short" });
  const fullDay = (iso: string) => f.date(iso, { day: "numeric", month: "short", year: "numeric" });
  const dayOf = (ms: number) => shortDay(new Date(ms).toISOString());
  const nameOf = (d: Pick<DamReading, "damName" | "damNameLocal">) => namePair(d.damName, d.damNameLocal, locale);

  // The newest reading of each dam (rows arrive newest first), fullest first.
  const readings = useMemo(() => (data?.data?.dams ?? []).map((d) => shownReading(d, locale)), [data, locale]);
  const dams = useMemo(
    () => readings.filter((d, i) => readings.findIndex((x) => x.damName === d.damName) === i).sort((a, b) => b.storagePct - a.storagePct),
    [readings],
  );
  const newest = dams.reduce<string | null>((max, d) => (!max || d.recordedAt > max ? d.recordedAt : max), null);
  const all = together(dams);

  // Canal releases: coming up first (soonest first), then past ones as sent.
  const today = now ? dayIST(now) : null;
  const canals = data?.data?.canals ?? [];
  const upcoming = canals.filter((c) => today !== null && canalDay(c) >= today).sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  const canalList = useShowAll([...upcoming, ...canals.filter((c) => !upcoming.includes(c))], 8);

  const trend = useMemo(() => {
    const stored = (historyData?.data ?? []).map((d) => shownReading(d, locale));
    return damTrend(stored.length > 0 ? stored : readings, dams.map((d) => d.damName));
  }, [historyData, readings, dams, locale]);
  /** Each dam's oldest and newest stored day, in the order of `dams`; null without two days. */
  const spans = dams.map((d, i) => {
    const points = trend.filter((r) => typeof r[`d${i}`] === "number");
    const [a, b] = [points[0], points[points.length - 1]];
    return points.length < 2 ? null : { dam: d, from: a.day, to: b.day, start: a[`d${i}`], end: b[`d${i}`] };
  });
  /** The dam whose storage changed most: the simple words and the "why?" speak about it. */
  const moved = spans.filter((s) => s !== null).sort((a, b) => Math.abs(b.end - b.start) - Math.abs(a.end - a.start))[0] ?? null;
  const change = moved && t.rich(moved.start === moved.end ? "trendSame" : "trendChange", { b: num, dam: nameOf(moved.dam).primary, from: shortDay(moved.from), start: pct(moved.start), end: pct(moved.end) });
  const flow = moved ? flowState(moved.dam) : "steady";

  const opened = dams.find((d) => d.damName === openDam) ?? null;
  const river = opened && getDamConfig(district)?.dams.find((c) => sameDam(c.name, opened.damName) || (opened.damNameLocal && c.nameLocal === opened.damNameLocal))?.river;

  const answer =
    dams.length > 0 ? (
      <>
        {change ?? t.rich("answer.one", { num, dam: nameOf(dams[0]).primary, pct: pct(dams[0].storagePct) })}
        {dams.length >= 2 && all !== null && <> {t.rich("answer.together", { num, n: dams.length, pct: pct(all) })}</>}
      </>
    ) : canals.length > 0 ? (
      t("answer.canals", { n: upcoming.length })
    ) : missing ? (
      why
    ) : undefined;

  return (
    <ModulePage>
      <PageHeader
        about={missing ? null : undefined}
        title={mt.label("water")}
        description={answer}
        freshness={newest ? { asOf: newest, maxAgeDays: MAX_AGE_DAYS } : undefined}
        source={dams[0]?.source ? { label: sourceName(dams[0].source), href: portal?.href } : undefined}
      />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}

      {missing && (
        <NotCollected
          topic="water"
          state={state}
          district={district}
          portals={portal ? [{ icon: Waves, title: portal.name, titleLang: "en", href: portal.href }] : []}
        />
      )}

      {dams.length > 0 && (
        <CardGrid cols="repeat(auto-fit, minmax(min(320px, 100%), 1fr))">
          {dams.map((d, i) => (
            <DamCard
              key={d.id}
              dam={d}
              locale={locale}
              day={newest && d.recordedAt.slice(0, 10) !== newest.slice(0, 10) ? shortDay(d.recordedAt) : null}
              before={spans[i] && { pct: spans[i].start, day: shortDay(spans[i].from) }}
              onOpen={() => setOpenDam(d.damName)}
            />
          ))}
        </CardGrid>
      )}

      {moved && flow !== "steady" && (
        <TopicWhy
          locale={locale}
          state={state}
          district={district}
          why={{
            q: t("why.q", { flow, dam: nameOf(moved.dam).primary }),
            a: t("why.a", { flow, in: f.number(litresPerSecond(moved.dam.inflow)), out: f.number(litresPerSecond(moved.dam.outflow)) }),
          }}
        />
      )}

      {trend.length >= 2 && (
        <div style={{ marginTop: 24 }}>
          <ChartCard
            title={t("trendTitle")}
            icon={LineChart}
            onCsv={() =>
              downloadCSV(
                trend.flatMap((r) => dams.flatMap((d, i) => (typeof r[`d${i}`] === "number" ? [{ day: r.day, dam: d.damName, percent_full: r[`d${i}`], source: d.source }] : []))),
                `${district}-dam-levels.csv`,
              )
            }
            units={t("trendUnits")}
            legend={dams.length > 1 ? dams.map((d, i) => ({ label: nameOf(d).primary, swatch: LINES[i % LINES.length].stroke, dash: LINES[i % LINES.length].strokeDasharray ?? "" })) : undefined}
            table={trend.map((r) => ({
              label: fullDay(r.day),
              value: dams
                .map((d, i) => (typeof r[`d${i}`] === "number" ? `${nameOf(d).primary} ${pct(r[`d${i}`] as number)}` : null))
                .filter(Boolean)
                .join(" · "),
            }))}
          >
            <TimeLines
              data={trend.map((r) => ({ ...r, at: Date.parse(r.day) }))}
              lines={dams.map((d, i) => ({ key: `d${i}`, name: nameOf(d).primary, ...LINES[i % LINES.length] }))}
              axisDay={dayOf}
              fullDay={(at) => fullDay(new Date(at).toISOString())}
              axisValue={pct}
              value={pct}
              yWidth={48}
              yDomain={[0, 100]}
            />
          </ChartCard>
        </div>
      )}

      {canals.length > 0 && (
        <Section title={t("canalsTitle")}>
          <Rows label={t("canalsTitle")}>
            {canalList.rows.map((c) => {
              const n = namePair(c.canalName, c.canalNameLocal, locale);
              const day = canalDay(c);
              return (
                <Row
                  key={c.id}
                  media={<IconChip icon={CalendarDays} size={36} />}
                  title={n.primary}
                  titleLang={n.primaryLang}
                  sub={[t("cusecs", { n: f.number(Math.round(c.releaseCusecs)) }), c.duration, c.targetArea].filter(Boolean).join(" · ")}
                  aside={
                    <>
                      <span style={{ display: "block" }}>{fullDay(c.scheduledDate)}</span>
                      {today !== null && <span style={{ display: "block", color: "var(--ftp-text-2)" }}>{t(`canalStatus.${day > today ? "soon" : day === today ? "today" : "done"}`)}</span>}
                    </>
                  }
                />
              );
            })}
          </Rows>
          {canalList.button}
        </Section>
      )}

      {answer && !missing && (
        <div style={{ marginTop: 24 }}>
          <AIInsightCard module="water" district={district} />
        </div>
      )}
      {!isLoading && <TopicNext locale={locale} state={state} district={district} topic="water" />}
      {!isLoading && (
        <PageEnd
          module="water"
          locale={locale}
          state={state}
          district={district}
          compare={dams.length > 0}
          shareText={
            dams.length > 0
              ? t("share", { district: districtName, list: dams.slice(0, 3).map((d) => `${nameOf(d).primary} ${pct(d.storagePct)}`).join(", ") })
              : mt.label("water")
          }
        />
      )}

      <DamSheet dam={opened} locale={locale} river={river || null} portal={portal} onClose={() => setOpenDam(null)} />
    </ModulePage>
  );
}

export default function WaterPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("water")}>
      <WaterPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
