/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Local industries — the places that give work here. In the sugar belt of
// Karnataka: its sugar factories and the money they still owe farmers.
//
//   header   the answer in one or two sentences
//   cards    one per place or factory, with the icon of its kind; a card
//            opens a sheet with every stored detail, the source, Call and
//            Directions. A factory card draws how much cane it can crush
//
// No totals of people, visitors or companies: the stored figures are round
// estimates that overlap (BKC, its diamond bourse and the NSE are one
// place), so their sum is not a number about the district. Names and figures
// stay as published. Words live in "page_industries".
"use client";

import { use, useState } from "react";
import { Factory, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFactories, useLocalIndustries } from "@/hooks/useRealtimeData";
import { CardGrid, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, Pill, useShowAll } from "@/components/district/ui";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import { PageActions } from "@/components/district/page-kit";
import AIInsightCard from "@/components/common/AIInsightCard";
import { downloadCSV } from "@/lib/csv";
import { useMoney } from "@/components/money/useMoney";
import { TapPicture } from "@/components/district/pictures";
import { useDistrictName, useModuleText } from "@/i18n/client";
import { placeLine } from "@/lib/place-line";
import { topShare } from "@/lib/top-share";
import { CRORE, FactorySheet, IndustrySheet, companiesOf, numeric, useGloss, visitorsOf, type FactoryRow, type LocalIndustry } from "./industry-parts";
import { industryIcon } from "./industry-icon";
import s from "./industries.module.css";

/** Districts whose page is about sugar factories. */
const SUGAR_BELT = new Set(["mandya", "mysuru-rural", "chamarajanagar", "kodagu"]);

type Props = { locale: string; state: string; district: string };

const CARDS = "repeat(auto-fill, minmax(min(300px, 100%), 1fr))";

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
  why,
}: {
  place: Props;
  answer?: React.ReactNode;
  source?: string;
  loading: boolean;
  error: boolean;
  csv: Array<Record<string, string | number | null | undefined>>;
  children: React.ReactNode;
  /** One "why?" from the figures above. */
  why: { q: string; a: string } | null;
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
          {why && <TopicWhy {...place} why={why} />}
          <TopicNext {...place} topic="industries" />
          <div style={{ marginTop: 24 }}>
            <AIInsightCard module="industries" district={place.district} />
          </div>
          <div style={{ marginTop: 24 }}>
            <PageActions
              locale={place.locale}
              district={place.district}
              moduleSlug="industries"
              shareText={mt.label("industries")}
              onCsv={csv.length > 0 ? () => downloadCSV(csv, `${place.district}-industries.csv`) : undefined}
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

  const latest = factories.map((f) => f.seasonData[0]).filter((x) => x !== undefined);
  const sum = (key: "totalArrears" | "farmersCount" | "totalCaneCrushed") => latest.reduce((n, x) => n + (x[key] ?? 0), 0);
  const recorded = latest.filter((x) => x.totalArrears != null);
  const owing = recorded.filter((x) => (x.totalArrears ?? 0) > 0);
  const cane = sum("totalCaneCrushed");
  const farmers = sum("farmersCount");
  const biggest = Math.max(0, ...factories.map((f) => f.capacity ?? 0));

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
      why={owing.length > 0 ? { q: t("sugar.whyQ"), a: t("sugar.whyA") } : recorded.length === 0 ? { q: t("sugar.noFigureQ"), a: t("sugar.noFigureA") } : null}
      csv={factories.flatMap((f) =>
        f.seasonData.map((x) => ({
          factory: f.name,
          location: f.location,
          season: x.season,
          cane_crushed_mt: x.totalCaneCrushed ?? "",
          recovery_pct: x.recoveryPct ?? "",
          frp_rate: x.frpRate ?? "",
          sap_rate: x.sapRate ?? "",
          arrears_cr: x.totalArrears ? (x.totalArrears / CRORE).toFixed(2) : "",
          farmers: x.farmersCount ?? "",
          status: x.status,
        })),
      )}
    >
      {factories.length > 0 && (
        <CardGrid cols="repeat(auto-fit, minmax(min(280px, 100%), 1fr))">
          {factories.map((f) => {
            const season = f.seasonData[0];
            const owed = season?.totalArrears;
            const where = placeLine(f.location, f.taluk);
            return (
              <TapPicture
                key={f.id}
                media={<IconChip icon={Factory} size={40} />}
                title={<span lang="en">{f.name}</span>}
                local={gloss("factoryType", f.type)}
                badge={owed == null ? undefined : <Pill tone={owed > 0 ? "warn" : "live"}>{owed > 0 ? t("sugar.owes", { amount: m.crore(owed / CRORE, 2) }) : t("sugar.paid")}</Pill>}
                onOpen={() => setOpenId(f.id)}
              >
                {where && <span className={s.place}><MapPin size={16} aria-hidden /><span>{where}</span></span>}
                {f.capacity != null && f.capacity > 0 && (
                  <span className={s.figure}>
                    <span className="ftp-body">{t("sugar.sheet.capacity")}</span>
                    <span className={`ftp-body ${s.value}`}>{t("sugar.sheet.capacityValue", { n: m.num(f.capacity) })}</span>
                    <span aria-hidden className={s.track}><span className={s.fill} style={{ width: `${(f.capacity / biggest) * 100}%` }} /></span>
                  </span>
                )}
                {season && <span className="ftp-body">{t("season", { season: season.season })}</span>}
              </TapPicture>
            );
          })}
        </CardGrid>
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
  const { rows, button } = useShowAll(places);

  return (
    <Shell
      place={place}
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
      why={{ q: t("local.whyQ"), a: t("local.whyA") }}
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
        <CardGrid cols={CARDS}>
          {rows.map((p) => (
            <TapPicture
              key={p.id}
              media={<IconChip icon={industryIcon(p)} size={40} />}
              title={<span lang="en">{p.name}</span>}
              local={gloss("cat", p.type || p.category) || undefined}
              onOpen={() => setOpenId(p.id)}
            >
              {p.location && <span className={s.place}><MapPin size={16} aria-hidden /><span lang="en">{p.location}</span></span>}
            </TapPicture>
          ))}
        </CardGrid>
      )}
      {button}
      <IndustrySheet p={places.find((p) => p.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </Shell>
  );
}
