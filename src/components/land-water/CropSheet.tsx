/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Everything about one crop: its typical price in both units, one sentence
// comparing it with about a week earlier at the same mandi (else the market
// day before; never advice on selling), the price over time, each mandi's
// price, and the day's lowest and highest.
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CropPrice } from "@/hooks/useRealtimeData";
import { useFormat } from "@/i18n/client";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { CHART_AXIS, ChartCard, chartTooltipStyle } from "@/components/district/visuals";
import { ActionLink, SheetBlock, SheetNote, SheetSmall } from "@/components/services-2/kit";
import { Row, Rows } from "@/components/services-2/rows";
import { dailySeries, dayOf, latestPerMarket, commodityKey, previousDay, weekBefore } from "./crop-data";
import { downloadCSV } from "@/lib/csv";

const AGMARKNET = "https://agmarknet.gov.in";
/** Fewer days than this read better as the sentence than as a line. */
const TREND_MIN = 4;
const bold = (chunks: React.ReactNode) => <strong>{chunks}</strong>;

export function CropSheet({
  crop,
  prices,
  unit,
  onClose,
}: {
  /** The crop's newest row. */
  crop: CropPrice;
  prices: CropPrice[];
  unit: "kg" | "quintal";
  onClose: () => void;
}) {
  const t = useTranslations("page_crops");
  const f = useFormat();

  const dp = (q: number) => Math.round(unit === "kg" ? q / 100 : q);
  const rupees = (n: number) => f.number(n, { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const perUnit = (q: number) => t("pricePer", { price: rupees(dp(q)), unit });
  const shortDay = (iso: string) => f.date(iso, { day: "numeric", month: "short" });
  const fullDay = (iso: string) => f.date(iso, { day: "numeric", month: "short", year: "numeric" });
  const pctText = (from: number, to: number) =>
    f.number(Math.abs(to - from) / from, { style: "percent", maximumFractionDigits: 1 });

  // ── Compared with about a week ago (same mandi) ──
  const week = weekBefore(prices, crop);
  const prev = week ? undefined : previousDay(prices, crop);
  const compare = (() => {
    const base = week ?? prev;
    if (!base || base.modalPrice <= 0) return t("noCompare", { crop: crop.commodity, market: crop.market });
    const diff = dp(Math.abs(crop.modalPrice - base.modalPrice));
    if (diff === 0) {
      return t.rich(week ? "weekSame" : "prevSame", { b: bold, date: shortDay(base.date), price: perUnit(crop.modalPrice) });
    }
    return t.rich(week ? "weekChange" : "prevChange", {
      b: bold,
      date: shortDay(base.date),
      day: shortDay(crop.date),
      old: perUnit(base.modalPrice),
      diff: t("pricePer", { price: rupees(diff), unit }),
      dir: crop.modalPrice > base.modalPrice ? "up" : "down",
      pct: pctText(base.modalPrice, crop.modalPrice),
    });
  })();

  // ── Price over time ──
  const { rows: series, oneMarket } = dailySeries(prices, crop);
  const trendSimple = (() => {
    if (series.length < 2) return null;
    const first = series[0];
    const last = series[series.length - 1];
    const a = dp(first.modalPrice);
    const b = dp(last.modalPrice);
    if (a === b) return t.rich("trendSame", { b: bold, price: rupees(b), unit, from: shortDay(first.date), to: shortDay(last.date) });
    return t.rich("trendChange", {
      b: bold,
      from: shortDay(first.date),
      to: shortDay(last.date),
      dir: b > a ? "up" : "down",
      oldPrice: rupees(a),
      newPrice: rupees(b),
      unit,
    });
  })();

  // ── Each mandi ──
  const markets = latestPerMarket(prices, commodityKey(crop.commodity));

  return (
    <DetailSheet
      open
      onClose={onClose}
      title={crop.commodity}
      subtitle={t("sheetSub", { market: crop.market, date: fullDay(crop.date) })}
      footer={<ActionLink href={AGMARKNET} primary newTab>{t("openAgmarknet")}</ActionLink>}
    >
      <div>
        <p className="ftp-stat-value">{perUnit(crop.modalPrice)}</p>
        <SheetSmall>
          {t(unit === "kg" ? "inQuintal" : "inKg", { price: rupees(Math.round(unit === "kg" ? crop.modalPrice : crop.modalPrice / 100)) })}
        </SheetSmall>
      </div>

      <SheetNote>{compare}</SheetNote>

      {series.length >= TREND_MIN && (
        <ChartCard
          title={t("trendTitle", { crop: crop.commodity })}
          onCsv={() =>
            downloadCSV(
              series.map((p) => ({ date: dayOf(p.date), crop: p.commodity, market: p.market, min_per_quintal: p.minPrice, usual_per_quintal: p.modalPrice, max_per_quintal: p.maxPrice, source: p.source })),
              `${crop.commodity.toLowerCase().match(/[a-z0-9]+/g)?.join("-") ?? "crop"}-prices.csv`,
            )
          }
          units={oneMarket ? t("trendUnitsOne", { unit, market: crop.market }) : t("trendUnitsAll", { unit })}
          simple={trendSimple}
          table={series.map((p) => ({
            label: oneMarket ? fullDay(p.date) : t("trendRowLabel", { date: fullDay(p.date), market: p.market }),
            value: t("trendRowValue", { modal: rupees(dp(p.modalPrice)), min: rupees(dp(p.minPrice)), max: rupees(dp(p.maxPrice)) }),
          }))}
        >
          <div dir="ltr">
            <ResponsiveContainer width="100%" height={190}>
              <LineChart data={series} margin={{ top: 5, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--ftp-border)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d) => shortDay(String(d))} tick={CHART_AXIS} stroke="var(--ftp-border)" minTickGap={20} />
                <YAxis tick={CHART_AXIS} stroke="var(--ftp-border)" width={56} tickFormatter={(v) => rupees(dp(Number(v)))} />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(v) => [perUnit(Number(v)), t("seriesTypical")]}
                  labelFormatter={(d) => fullDay(String(d))}
                />
                <Line type="linear" dataKey="modalPrice" stroke="var(--ftp-brand)" strokeWidth={2} dot={false} isAnimationActive={false} name={t("seriesTypical")} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      )}

      {markets.length > 1 && (
        <SheetBlock title={t("marketsTitle", { n: markets.length })}>
          <Rows>
            {markets.map((m) => (
              <Row
                key={m.id}
                title={m.market}
                sub={`${shortDay(m.date)} · ${t("cardRange", { min: rupees(dp(m.minPrice)), max: rupees(dp(m.maxPrice)) })}`}
                aside={<strong className="ftp-num">{perUnit(m.modalPrice)}</strong>}
              />
            ))}
          </Rows>
        </SheetBlock>
      )}

      <DetailList
        rows={[
          { label: t("rowLowest"), value: perUnit(crop.minPrice) },
          { label: t("rowHighest"), value: perUnit(crop.maxPrice) },
          { label: t("rowVariety"), value: crop.variety && crop.variety !== "Other" ? crop.variety : null },
          { label: t("rowSource"), value: crop.source },
        ]}
      />
      <SheetSmall>{t("modalHelp")}</SheetSmall>
    </DetailSheet>
  );
}
