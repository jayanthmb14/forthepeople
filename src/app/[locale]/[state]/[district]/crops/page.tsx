/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Crop prices: what will my crop fetch?
//   what the first crop sold for, where and when, beside the government's
//   support price when we hold a verified one (lib/crops/support-price)
//   → one card per crop sold that day (price, change); a card opens the crop's sheet → crops
//   last sold earlier, each with its own date → why the price is old → news, CSV, share.
//
// Only the newest market day is "the latest". When that day is over a week
// old nothing is said about prices going up or down.
// Data: useCropPrices() → the newest ≤ 100 AGMARKNET rows, in rupees per
// quintal (100 kg), which is how farmers sell, so 100 kg comes first; the
// switch only changes how prices are shown.
"use client";

import React, { use, useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Equal, type LucideIcon } from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { CardGrid, Chips, EmptyState, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, Section, useShowAll } from "@/components/district/ui";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { ageInDays, useClientNow } from "@/components/district/page-kit";
import { TapPicture } from "@/components/district/pictures";
import s from "@/components/district/pictures.module.css";
import { townName } from "@/i18n/town-name";
import { cropIcon } from "@/components/land-water/crop-icon";
import { CropSheet } from "@/components/land-water/CropSheet";
import { marketPlace, useCropMoney, type CropUnit } from "@/components/land-water/useCropMoney";
import { MOVES_MAX_AGE_DAYS, byMarketDay, commodityKey, dayOf, everydayFirst, latestPerCrop, previousDay, weekBefore } from "@/components/land-water/crop-data";
import NotCollected, { useNotCollected } from "@/components/district/NotCollected";
import PageEnd from "@/components/services-1/PageEnd";
import { SearchBox } from "@/components/services-2/kit";
import { Row, Rows } from "@/components/services-2/rows";
import { useCropName } from "@/hooks/useCropName";
import { useFreshness } from "@/hooks/useFreshness";
import { useCropPrices, type CropPrice } from "@/hooks/useRealtimeData";
import { useDistrictName, useFormat, useModuleText } from "@/i18n/client";
import { cropMatches } from "@/lib/crop-names";
import { supportPrice } from "@/lib/crops/support-price";
import { maxAgeHoursOf } from "@/lib/constants/dataset-collection";
import { downloadCSV, todayISO } from "@/lib/csv";
import { agmarknetMarketsInDistrict } from "@/scraper/lib/district-aliases";

const AGMARKNET = { label: "AGMARKNET", href: "https://agmarknet.gov.in" };
const MAX_AGE_DAYS = (maxAgeHoursOf("crops") ?? 168) / 24;
const FIRST_SHOWN = 6;
const EARLIER_FIRST = 5;
/** Show the crop search box when there are more rows than this. */
const SEARCH_FROM = 12;

function CropsPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_crops");
  const f = useFormat();
  const crop = useCropName();
  const mt = useModuleText();
  const districtName = useDistrictName(state, district);
  const { missing, why } = useNotCollected("crops", state, district);
  const { data, isLoading, error } = useCropPrices(district, state);
  const [unit, setUnit] = useState<CropUnit>("quintal");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const closeSheet = useCallback(() => setOpenKey(null), []);
  const now = useClientNow();
  const isLate = useFreshness(state, district).primary("crops")?.status === "late";

  // ₹ for 100 kg → the unit the reader picked.
  const { dp, rupees, perUnit } = useCropMoney(unit);
  const hundredKg = useCropMoney("quintal").rupees;
  const shortDay = (iso: string) => f.date(iso, { day: "numeric", month: "short" });
  const fullDay = (iso: string) => f.date(iso, { day: "numeric", month: "short", year: "numeric" });

  const prices = useMemo(() => data?.data ?? [], [data]);
  const latestByCrop = useMemo(() => latestPerCrop(prices), [prices]);
  const { onDay, earlier } = useMemo(() => {
    const byDay = byMarketDay(latestByCrop);
    return { ...byDay, onDay: everydayFirst(byDay.onDay) };
  }, [latestByCrop]);
  const openCrop = openKey ? latestByCrop.find((p) => commodityKey(p.commodity) === openKey) ?? null : null;
  const day = onDay[0]?.date ?? null;
  // The crop the simple words speak about, and the support price of its season.
  const lead = onDay[0] ?? null;
  const support = lead ? supportPrice(lead.commodity, lead.date) : null;
  const gap = lead && support !== null ? Math.round(lead.modalPrice) - support : null;
  const bold = (c: React.ReactNode) => <strong>{c}</strong>;
  /** "K.R. Pet APMC" → "K R Pete", or its name in Hindi or Kannada. */
  const town = (market: string) => townName(marketPlace(market), state, district, locale);
  const marketName = (market: string) => t("marketName", { market: town(market) });

  // Next to the market day before at the same mandi, only while the prices are recent.
  const canCompare = day !== null && now > 0 && ageInDays(day, now) <= MOVES_MAX_AGE_DAYS;
  const before = (p: CropPrice) => (canCompare ? previousDay(prices, p) : undefined);
  const compared = onDay.flatMap((p) => {
    const prev = before(p);
    return prev ? [p.modalPrice - prev.modalPrice] : [];
  });
  const up = compared.filter((d) => d > 0).length;
  const down = compared.filter((d) => d < 0).length;

  /** The change since the market day before, or since about a week before (the date is said), else the day's range; none when the price stood alone. */
  const change = (p: CropPrice): { icon?: LucideIcon; text: string } | null => {
    const prev = before(p) ?? (canCompare ? weekBefore(prices, p) : undefined);
    if (prev) {
      const by = dp(Math.abs(p.modalPrice - prev.modalPrice));
      if (by === 0) return { icon: Equal, text: t("cardSame", { date: shortDay(prev.date) }) };
      const more = p.modalPrice > prev.modalPrice;
      return { icon: more ? ArrowUp : ArrowDown, text: t(more ? "cardMore" : "cardLess", { amount: rupees(by), date: shortDay(prev.date) }) };
    }
    const [min, max] = [rupees(dp(p.minPrice)), rupees(dp(p.maxPrice))];
    return min === max ? null : { text: t("cardRange", { min, max }) };
  };

  const list = useShowAll(onDay.filter((p) => cropMatches(search, crop(p.commodity), p.commodity)), FIRST_SHOWN);
  const older = useShowAll(earlier, EARLIER_FIRST);

  const onCsv = () =>
    downloadCSV(
      prices.map((p) => ({
        [t("csvDate")]: dayOf(p.date),
        [t("csvCommodity")]: p.commodity,
        [t("csvMarket")]: p.market,
        [t("csvMin")]: p.minPrice,
        [t("csvModal")]: p.modalPrice,
        [t("csvMax")]: p.maxPrice,
      })),
      `forthepeople_${district}_crop-prices_${todayISO()}.csv`,
    );

  const shareText = day
    ? t("share", {
        date: fullDay(day),
        district: districtName,
        list: new Intl.ListFormat(f.intl, { style: "short", type: "unit" }).format(
          onDay.slice(0, 3).map((p) => t("shareItem", { crop: crop(p.commodity), price: perUnit(p.modalPrice) })),
        ),
      })
    : undefined;

  // No AGMARKNET mandi is inside this district (New Delhi): say so, rather
  // than "not yet" (src/scraper/lib/district-aliases.ts, Sept 2026 audit).
  const noMandiHere = agmarknetMarketsInDistrict(district)?.length === 0;

  return (
    <ModulePage>
      <PageHeader
        about={missing ? null : undefined}
        title={mt.label("crops")}
        description={
          lead ? (
            <>
              {t.rich("answer.sold", {
                crop: crop(lead.commodity).replace(/\s*\(.*\)$/, ""),
                price: hundredKg(Math.round(lead.modalPrice)),
                market: town(lead.market),
                date: fullDay(lead.date),
                b: bold,
              })}
              {gap !== null && support !== null && <> {t("answer.support", { gap: hundredKg(Math.abs(gap)), dir: gap === 0 ? "same" : gap > 0 ? "more" : "less", support: hundredKg(support) })}</>}
              {isLate ? <> {t("answer.noNewer")}</> : onDay.length > 1 && <> {t("answer.others", { n: onDay.length - 1 })}</>}
              {up + down > 0 && <> {t("answer.moved", { up, down })}</>}
            </>
          )
            : isLoading
              ? undefined
              : noMandiHere
                ? t("emptyNoMandiBody")
                : missing
                  ? why
                  : undefined
        }
        freshness={day ? { asOf: day, maxAgeDays: MAX_AGE_DAYS } : undefined}
        source={day ? AGMARKNET : undefined}
      />

      {isLoading && <LoadingShell rows={5} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && !day && (
        <NotCollected topic="crops" state={state} district={district} rti={false} />
      )}

      {day && (
        <>
          <Section title={t("latestTitle", { date: fullDay(day) })}>
            <div style={{ marginBottom: 12 }}>
              <Chips
                label={t("unitGroup")}
                value={unit}
                onChange={(v) => setUnit(v as CropUnit)}
                items={[
                  { value: "quintal", label: t("unitQuintal") },
                  { value: "kg", label: t("unitKg") },
                ]}
              />
            </div>
            {onDay.length > SEARCH_FROM && (
              <div style={{ marginBottom: 12 }}>
                <SearchBox id="crop-search" label={t("searchLabel")} placeholder={t("searchPlaceholder")} value={search} onChange={setSearch} />
              </div>
            )}
            {list.rows.length === 0 ? (
              <EmptyState title={t("noMatch", { q: search })} />
            ) : (
              <CardGrid cols="repeat(auto-fill, minmax(min(300px, 100%), 1fr))">
                {list.rows.map((p) => {
                  const c = change(p);
                  return (
                    <TapPicture
                      key={p.id}
                      media={<IconChip icon={cropIcon(p.commodity)} size={40} />}
                      title={crop(p.commodity)}
                      local={marketName(p.market)}
                      onOpen={() => setOpenKey(commodityKey(p.commodity))}
                    >
                      <span>
                        <span className={s.price}>
                          <span className={s.priceValue}>{rupees(dp(p.modalPrice))}</span>
                          <span className={s.unit}>{t(unit === "kg" ? "perKg" : "perQuintal")}</span>
                        </span>
                        {c && (
                          <span className={`ftp-body ${s.move}`}>
                            {c.icon && <c.icon size={16} aria-hidden />}
                            {c.text}
                          </span>
                        )}
                      </span>
                    </TapPicture>
                  );
                })}
              </CardGrid>
            )}
            {list.button}
            {/* Ours are old: say where today's price is. */}
            {isLate && (
              <a href={AGMARKNET.href} target="_blank" rel="noopener noreferrer" className="ftp-link">
                {t("todayElsewhere")}
              </a>
            )}
          </Section>

          {earlier.length > 0 && (
            <Section title={t("earlierTitle", { unit })}>
              <Rows label={t("earlierTitle", { unit })}>
                {older.rows.map((p) => (
                  <Row
                    key={p.id}
                    media={<IconChip icon={cropIcon(p.commodity)} size={36} />}
                    title={crop(p.commodity)}
                    sub={`${marketName(p.market)} · ${fullDay(p.date)}`}
                    aside={<span className="ftp-num">{rupees(dp(p.modalPrice))}</span>}
                    ariaLabel={`${crop(p.commodity)}, ${perUnit(p.modalPrice)}, ${marketName(p.market)}, ${fullDay(p.date)}`}
                    onOpen={() => setOpenKey(commodityKey(p.commodity))}
                  />
                ))}
              </Rows>
              {older.button}
            </Section>
          )}
        </>
      )}

      {day && <TopicWhy locale={locale} state={state} district={district} why={isLate ? { q: t("why.q"), a: t("why.a", { district: districtName, date: fullDay(day) }) } : { q: t("why.freshQ"), a: t("why.freshA") }} />}
      <TopicNext locale={locale} state={state} district={district} topic="crops" />
      <PageEnd
        module="crops"
        locale={locale}
        state={state}
        district={district}
        shareText={shareText}
        onCsv={prices.length > 0 ? onCsv : undefined}
        csvLabel={t("csvButton")}
      />

      {openCrop && <CropSheet crop={openCrop} prices={prices} unit={unit} town={town} onClose={closeSheet} />}
    </ModulePage>
  );
}

export default function CropsPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("crops")}>
      <CropsPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
