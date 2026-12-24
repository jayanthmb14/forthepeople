/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Local industries — the places that give work here. In the sugar belt of
// Karnataka: its sugar factories and the money they still owe farmers.
//
//   header   the answer in one or two sentences
//   list     one row per place or factory; a row opens a sheet with every
//            stored detail, the source, Call and Directions
//
// No totals of people, visitors or companies: the stored figures are round
// estimates that overlap (BKC, its diamond bourse and the NSE are one
// place), so their sum is not a number about the district. Names and figures
// stay as published. Words live in "page_industries".
"use client";

import { use, useState } from "react";
import { useTranslations } from "next-intl";
import { useFactories, useLocalIndustries } from "@/hooks/useRealtimeData";
import { ModulePage, PageHeader, LoadingShell, ErrorBlock, useShowAll } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";
import AIInsightCard from "@/components/common/AIInsightCard";
import { downloadCsv } from "@/components/money/MoneyToolbar";
import { useMoney } from "@/components/money/useMoney";
import { Row, Rows } from "@/components/services-2/rows";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { placeLine } from "@/lib/place-line";
import { topShare } from "@/lib/top-share";
import { CRORE, FactorySheet, IndustrySheet, companiesOf, numeric, useGloss, visitorsOf, type FactoryRow, type LocalIndustry } from "./industry-parts";

/** Districts whose page is about sugar factories. */
const SUGAR_BELT = new Set(["mandya", "mysuru-rural", "chamarajanagar", "kodagu"]);

type Props = { locale: string; state: string; district: string };

const num = (c: React.ReactNode) => <strong className="ftp-num">{c}</strong>;

export default function IndustriesPage({ params }: { params: Promise<Props> }) {
  const place = use(params);
  return SUGAR_BELT.has(place.district) ? <SugarFactories {...place} /> : <Places {...place} />;
}

/** What both pages share: the header, the list (or its loading and error states) and the page's end. */
function Shell({
  place,
  answer,
  source,
  loading,
  error,
  csv,
  children,
}: {
  place: Props;
  answer?: React.ReactNode;
  source?: string;
  loading: boolean;
  error: boolean;
  csv: Array<Record<string, string | number | null | undefined>>;
  children: React.ReactNode;
}) {
  const mt = useModuleText();
  return (
    <ModulePage>
      <PageHeader title={mt.label("industries")} description={answer} source={answer && source ? { label: source } : undefined} />
      {loading && <LoadingShell rows={5} />}
      {error && <ErrorBlock />}
      {children}
      {answer && (
        <>
          <div style={{ marginTop: 24 }}>
            <AIInsightCard module="industries" district={place.district} />
          </div>
          <div style={{ marginTop: 24 }}>
            <PageActions
              locale={place.locale}
              district={place.district}
              moduleSlug="industries"
              shareText={mt.label("industries")}
              onCsv={csv.length > 0 ? () => downloadCsv(`${place.district}-industries.csv`, csv) : undefined}
            />
          </div>
        </>
      )}
    </ModulePage>
  );
}

function SugarFactories(place: Props) {
  const t = useTranslations("page_industries");
  const m = useMoney();
  const gloss = useGloss();
  const districtName = useDistrictName(place.state, place.district);
  const { data, isLoading, error } = useFactories(place.district, place.state);
  const factories = (data?.data ?? []) as FactoryRow[];
  const [openId, setOpenId] = useState<string | null>(null);

  const latest = factories.map((f) => f.seasonData[0]).filter((s) => s !== undefined);
  const sum = (key: "totalArrears" | "farmersCount" | "totalCaneCrushed") => latest.reduce((n, s) => n + (s[key] ?? 0), 0);
  const recorded = latest.filter((s) => s.totalArrears != null);
  const owing = recorded.filter((s) => (s.totalArrears ?? 0) > 0);
  const cane = sum("totalCaneCrushed");
  const farmers = sum("farmersCount");

  return (
    <Shell
      place={place}
      loading={isLoading}
      error={Boolean(error)}
      answer={
        factories.length === 0 ? undefined : (
          <>
            {recorded.length === 0
              ? t.rich("sugar.count", { total: factories.length, district: districtName, num })
              : owing.length > 0
                ? t.rich("sugar.owed", { amount: m.crore(sum("totalArrears") / CRORE, 2), owing: owing.length, total: recorded.length, num })
                : t.rich("sugar.none", { total: recorded.length, num })}
            {cane > 0 && farmers > 0 && <> {t("sugar.crushed", { cane: m.num(cane), farmers: m.num(farmers) })}</>}
          </>
        )
      }
      csv={factories.flatMap((f) =>
        f.seasonData.map((s) => ({
          factory: f.name,
          location: f.location,
          season: s.season,
          cane_crushed_mt: s.totalCaneCrushed ?? "",
          recovery_pct: s.recoveryPct ?? "",
          frp_rate: s.frpRate ?? "",
          sap_rate: s.sapRate ?? "",
          arrears_cr: s.totalArrears ? (s.totalArrears / CRORE).toFixed(2) : "",
          farmers: s.farmersCount ?? "",
          status: s.status,
        })),
      )}
    >
      {factories.length > 0 && (
        <Rows label={t("sugar.listAria")}>
          {factories.map((f) => {
            const season = f.seasonData[0];
            const owed = season?.totalArrears;
            return (
              <Row
                key={f.id}
                title={f.name}
                titleLang="en"
                sub={[gloss("factoryType", f.type), placeLine(f.location, f.taluk), season ? t("season", { season: season.season }) : null].filter(Boolean).join(" · ")}
                aside={owed == null ? undefined : owed > 0 ? t("sugar.owes", { amount: m.crore(owed / CRORE, 2) }) : t("sugar.paid")}
                onOpen={() => setOpenId(f.id)}
              />
            );
          })}
        </Rows>
      )}
      <FactorySheet f={factories.find((f) => f.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </Shell>
  );
}

function Places(place: Props) {
  const t = useTranslations("page_industries");
  const gloss = useGloss();
  const districtName = useDistrictName(place.state, place.district);
  const { data, isLoading, error } = useLocalIndustries(place.district, place.state);
  const places = (data?.data ?? []) as LocalIndustry[];
  const [openId, setOpenId] = useState<string | null>(null);

  const counts = new Map<string, number>();
  for (const p of places) if (p.category?.trim()) counts.set(p.category.trim(), (counts.get(p.category.trim()) ?? 0) + 1);
  const top = topShare([...counts], ([, n]) => n);
  const { rows, button } = useShowAll(places, 8);

  return (
    <Shell
      place={place}
      source={t("sourceLabel")}
      loading={isLoading}
      error={Boolean(error)}
      answer={
        places.length === 0 ? undefined : (
          <>
            {t.rich("local.count", { total: places.length, district: districtName, num })}
            {top?.share === "most" && <> {t("local.top", { name: gloss("cat", top.row[0]), n: top.count })}</>}
          </>
        )
      }
      csv={places.map((p) => ({
        name: p.name,
        category: p.category ?? "",
        type: p.type ?? "",
        location: p.location ?? "",
        visitors_per_year: visitorsOf(p) ?? "",
        companies: companiesOf(p) ?? "",
        area: numeric(p.details?.area) ?? numeric(p.details?.area_acres) ?? "",
        source: p.source ?? "",
      }))}
    >
      {places.length > 0 && (
        <Rows label={t("local.listAria")}>
          {rows.map((p) => (
            <Row
              key={p.id}
              title={p.name}
              titleLang="en"
              sub={[gloss("cat", p.type || p.category), p.location].filter(Boolean).join(" · ")}
              onOpen={() => setOpenId(p.id)}
            />
          ))}
        </Rows>
      )}
      {button}
      <IndustrySheet p={places.find((p) => p.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </Shell>
  );
}
