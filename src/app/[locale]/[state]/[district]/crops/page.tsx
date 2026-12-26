/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Crop prices: what will my crop fetch?
//   one sentence (how many crops, on which market day, how many rose or fell)
//   → one card per crop sold that day (price, change); a card opens the crop's sheet → crops
//   last sold earlier, each with its own date → news, CSV, share.
//
// Only the newest market day is "the latest". When that day is over a week
// old nothing is said about prices going up or down.
// Data: useCropPrices() → the newest ≤ 100 AGMARKNET rows, in rupees per
// quintal (100 kg); the Kg / Quintal switch only changes how they are shown.
"use client";

import { use, useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Equal, type LucideIcon } from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { CardGrid, Chips, EmptyState, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, Section, useShowAll } from "@/components/district/ui";
import TopicNext from "@/components/facts/TopicNext";
import { ageInDays, useClientNow } from "@/components/district/page-kit";
import { TapPicture } from "@/components/district/pictures";
import s from "@/components/district/pictures.module.css";
import { cropIcon } from "@/components/land-water/crop-icon";
import { CropSheet } from "@/components/land-water/CropSheet";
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
import { maxAgeHoursOf } from "@/lib/constants/dataset-collection";
import { downloadCSV, todayISO } from "@/lib/csv";
import { agmarknetMarketsInDistrict } from "@/scraper/lib/district-aliases";

type Unit = "kg" | "quintal";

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
  const [unit, setUnit] = useState<Unit>("kg");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const closeSheet = useCallback(() => setOpenKey(null), []);
  const now = useClientNow();
  const isLate = useFreshness(state, district).primary("crops")?.status === "late";

  // ₹/quintal → the unit the reader picked.
  const dp = (price: number) => Math.round(unit === "kg" ? price / 100 : price);
  const rupees = (n: number) => f.number(n, { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const perUnit = (quintalPrice: number) => t("pricePer", { price: rupees(dp(quintalPrice)), unit });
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
  const markets = day ? new Set(prices.filter((p) => dayOf(p.date) === dayOf(day)).map((p) => p.market)).size : 0;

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
          day
            ? t.rich("answer", {
                n: onDay.length,
                markets,
                district: districtName,
                date: fullDay(day),
                moved: up + down > 0 ? "yes" : "no",
                up,
                down,
                b: (c) => <strong>{c}</strong>,
              })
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
                onChange={(v) => setUnit(v as Unit)}
                items={[
                  { value: "kg", label: t("perKg") },
                  { value: "quintal", label: t("perQuintal") },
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
                      local={p.market}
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
            <Section title={t("earlierTitle")}>
              <Rows label={t("earlierTitle")}>
                {older.rows.map((p) => (
                  <Row
                    key={p.id}
                    media={<IconChip icon={cropIcon(p.commodity)} size={36} />}
                    title={crop(p.commodity)}
                    sub={`${p.market} · ${fullDay(p.date)}`}
                    aside={<span className="ftp-num">{perUnit(p.modalPrice)}</span>}
                    onOpen={() => setOpenKey(commodityKey(p.commodity))}
                  />
                ))}
              </Rows>
              {older.button}
            </Section>
          )}
        </>
      )}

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

      {openCrop && <CropSheet crop={openCrop} prices={prices} unit={unit} onClose={closeSheet} />}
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
