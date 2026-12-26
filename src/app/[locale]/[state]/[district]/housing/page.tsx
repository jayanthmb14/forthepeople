/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Housing schemes: can I get help for a house, and are the houses built?
//   one sentence (houses planned, finished, being built, or that we have no
//   count) → a ring and bars when the houses are counted → one list of schemes;
//   a row opens who can get it, the steps, how to apply and the money → the
//   steps from the form to the money → news, share.
// Data: useHousing() (counts and money per scheme and year) matched to the
// housing rows of useSchemes() by housing-kinds.ts. Scheme names and
// eligibility stay as published. A 0 the source did not report is never shown.
"use client";

import { use, useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Building, Building2, Hammer, HandHeart, House, Landmark, MapPin, type LucideIcon } from "lucide-react";
import ModuleErrorBoundary from "@/components/common/ModuleErrorBoundary";
import { DetailList, DetailSheet } from "@/components/district/DetailSheet";
import { Card, ErrorBlock, IconChip, LoadingShell, ModulePage, PageHeader, PictureCard, Pill, Section } from "@/components/district/ui";
import { CompareBars, HowItWorks, Ring } from "@/components/district/visuals";
import { Pair } from "@/components/services-1/pictures";
import NotCollected, { useNotCollected } from "@/components/district/NotCollected";
import TopicNext, { TopicWhy } from "@/components/facts/TopicNext";
import PageEnd from "@/components/services-1/PageEnd";
import { ActionLink, SheetBlock, SheetNote, SheetSmall, dataLang, extUrl, firstUrl } from "@/components/services-2/kit";
import { Row, Rows } from "@/components/services-2/rows";
import { useHousing, useSchemes, type HousingScheme, type Scheme } from "@/hooks/useRealtimeData";
import { useDistrictName, useFormat, useModuleText, usePlaceText } from "@/i18n/client";
import { downloadCSV, todayISO } from "@/lib/csv";
import { amountBasis } from "@/lib/schemes/amount-basis";
import { FAMILY_SITE, brandOf, familyOf, isHousingScheme, stepsOf, whereOfFamily, whereOfLevel, type Family, type Where } from "./housing-kinds";

/** The API sends every column; the shared type does not list updatedAt. */
type HousingRow = HousingScheme & { updatedAt?: string | null };

/** One housing scheme on the page, with what we could match about it. */
interface Item {
  id: string;
  name: string;
  family: Family;
  where: Where | null;
  /** The district's scheme-list row for the same scheme, when there is one. */
  info: Scheme | null;
  /** The progress row (counts and money), when there is one. */
  row: HousingRow | null;
  applyUrl: string | null;
}

/** The picture of each family: a village house, a town, the state, the city. */
const FAMILY_ICON: Record<Family, LucideIcon> = { pmayg: House, pmayu: Building2, state: Landmark, city: Building, other: HandHeart };

/** Has the source counted anything beyond the plan? */
const started = (h: HousingRow) => h.sanctioned > 0 || h.completed > 0 || h.inProgress > 0;

function HousingPageInner({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const base = `/${locale}/${state}/${district}`;
  const t = useTranslations("page_housing");
  const f = useFormat();
  const mt = useModuleText();
  const place = usePlaceText();
  const districtName = useDistrictName(state, district);
  const { missing, why } = useNotCollected("housing", state, district);
  const stateName = place.state(state, state);
  const { data, isLoading, error } = useHousing(district, state);
  const { data: schemeData } = useSchemes(district, state);
  const [openId, setOpenId] = useState<string | null>(null);
  const closeSheet = useCallback(() => setOpenId(null), []);

  const n = (v: number) => f.number(v);
  const rupees = (v: number) => f.number(v, { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const crore = (v: number | null | undefined) =>
    v === null || v === undefined ? null : t("crore", { n: f.number(v / 10_000_000, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });
  const fy = (year: string) => t("fy", { year });
  const whereText = (w: Where) => (w === "india" ? t("where.india") : w === "state" ? t("where.state", { state: stateName }) : t("where.local", { district: districtName }));

  const rows: HousingRow[] = data?.data ?? [];
  const listed = ((schemeData?.data ?? []) as Scheme[]).filter((s) => s.active && isHousingScheme(s.category, s.name));

  const itemOf = (id: string, name: string, info: Scheme | null, row: HousingRow | null): Item => {
    const family = familyOf(name);
    return {
      id,
      name,
      family,
      where: whereOfLevel(info?.level) ?? whereOfFamily(family),
      info,
      row,
      applyUrl: FAMILY_SITE[family] ?? extUrl(info?.applyUrl),
    };
  };
  // Each progress row, matched to the scheme list by brand ("pmayg", "rgrhcl"),
  // then the schemes the district lists without any count.
  const matched = rows.map((r) => {
    const brand = brandOf(r.schemeName);
    return itemOf(r.id, r.schemeName, brand ? listed.find((s) => brandOf(s.name) === brand) ?? null : null, r);
  });
  const used = new Set(matched.map((x) => x.info?.id));
  const items = [...matched, ...listed.filter((s) => !used.has(s.id)).map((s) => itemOf(`info-${s.id}`, s.name, s, null))];
  const open = items.find((x) => x.id === openId) ?? null;

  const sum = (k: "targetHouses" | "sanctioned" | "completed" | "inProgress") => rows.reduce((a, h) => a + h[k], 0);
  const counted = rows.some(started);
  const years = [...new Set(rows.map((h) => h.fiscalYear))].sort();
  const period = years.length === 0 ? "" : years.length === 1 ? fy(years[0]) : t("fyRange", { from: years[0], to: years[years.length - 1] });
  const updated = rows.reduce<string | null>((m, r) => (r.updatedAt && (!m || r.updatedAt > m) ? r.updatedAt : m), null);

  const bold = (c: React.ReactNode) => <strong>{c}</strong>;
  const counts = { district: districtName, done: n(sum("completed")), target: n(sum("targetHouses")), fy: period };
  const countsKey = counted ? "answer" : "answerPlanned";
  const answer =
    rows.length > 0
      ? t.rich(countsKey, { ...counts, b: bold })
      : items.length > 0
        ? t.rich("answerNoRows", { district: districtName, count: items.length, b: bold })
        : missing
          ? why
          : undefined;

  /** The one line under a scheme's name. */
  const line = ({ row, family }: Item): string =>
    row && started(row)
      ? t("card.progress", { done: n(row.completed), sanctioned: n(row.sanctioned) })
      : row
        ? t("card.progressPlanned", { target: n(row.targetHouses), fy: fy(row.fiscalYear) })
        : t(`family.${family}.what`);

  const onCsv = () =>
    downloadCSV(
      rows.map((r) => ({
        Scheme: r.schemeName,
        "Financial year": r.fiscalYear,
        "Houses planned": r.targetHouses,
        Sanctioned: started(r) ? r.sanctioned : "",
        Finished: started(r) ? r.completed : "",
        "Being built": started(r) ? r.inProgress : "",
        "Funds set aside (Rs)": r.fundsAllocated ?? "",
        "Funds released (Rs)": r.fundsReleased ?? "",
        "Funds spent (Rs)": r.fundsSpent ?? "",
        Source: r.source,
      })),
      `forthepeople_${district}_housing_${todayISO()}.csv`,
    );

  const source = open?.row?.source ?? open?.info?.source ?? null;
  const sourceUrl = firstUrl(source);

  return (
    <ModulePage>
      <PageHeader about={missing ? null : undefined} title={mt.label("housing")} description={answer} freshness={updated ? { asOf: updated, thresholdHours: 24 * 35 } : undefined} />

      {isLoading && <LoadingShell rows={4} />}
      {error && <ErrorBlock />}
      {!isLoading && !error && items.length === 0 && <NotCollected topic="housing" state={state} district={district} />}

      {!isLoading && !error && items.length > 0 && (
        <>
          {counted && (
            <PictureCard icon={Hammer} title={t("picture.title")}>
              <Pair picture={sum("targetHouses") > 0 && <Ring pct={(sum("completed") / sum("targetHouses")) * 100} label={t("picture.ring")} />}>
                <CompareBars
                  max={Math.max(sum("targetHouses"), sum("sanctioned"))}
                  label={t("picture.title")}
                  rows={[
                    { label: t("tiles.sanctioned"), value: sum("sanctioned"), text: n(sum("sanctioned")) },
                    { label: t("tiles.inProgress"), value: sum("inProgress"), text: n(sum("inProgress")) },
                  ]}
                />
              </Pair>
            </PictureCard>
          )}
          <Section title={t("list")}>
            <Rows label={t("list")}>
              {items.map((it) => (
                <Row
                  key={it.id}
                  longTitle
                  media={<IconChip icon={FAMILY_ICON[it.family]} size={36} />}
                  title={it.name}
                  titleLang={dataLang(it.name, locale)}
                  sub={line(it)}
                  aside={it.where ? <Pill tone="brand" icon={MapPin}>{whereText(it.where)}</Pill> : undefined}
                  onOpen={() => setOpenId(it.id)}
                />
              ))}
            </Rows>
          </Section>

          <Section title={t("how.title")}>
            <Card>
              <HowItWorks steps={stepsOf("other").map((k) => ({ title: t(`how.${k}.title`), body: t(`how.${k}.body`) }))} />
            </Card>
          </Section>
          {items.some((x) => x.family === "pmayg") && <TopicWhy locale={locale} state={state} district={district} why={{ q: t("why.q"), a: t("why.a") }} />}
        </>
      )}

      <TopicNext locale={locale} state={state} district={district} topic="housing" />
      <PageEnd module="housing" locale={locale} state={state} district={district} shareText={rows.length > 0 ? t.markup(countsKey, { ...counts, b: (c) => c }) : undefined} onCsv={rows.length > 0 ? onCsv : undefined} />

      {open && (
        <DetailSheet
          open
          onClose={closeSheet}
          icon={FAMILY_ICON[open.family]}
          title={open.name}
          titleLang={dataLang(open.name, locale)}
          footer={
            <>
              {open.applyUrl && (
                <ActionLink href={open.applyUrl} primary newTab>
                  {open.family === "pmayg" ? t("sheet.checkName") : t("sheet.apply")}
                </ActionLink>
              )}
              {open.family === "pmayg" ? (
                <ActionLink href={`${base}/gram-panchayat`}>{t("sheet.panchayat")}</ActionLink>
              ) : (
                <ActionLink href={`${base}/offices`}>{t("sheet.offices")}</ActionLink>
              )}
            </>
          }
        >
          <SheetNote>{t(`family.${open.family}.what`)}</SheetNote>
          <DetailList
            rows={[
              {
                label: t("sheet.who"),
                value: open.info?.eligibility ?? t(`family.${open.family}.who`),
                lang: open.info?.eligibility ? dataLang(open.info.eligibility, locale) : undefined,
              },
              { label: t("sheet.where"), value: open.where ? whereText(open.where) : null },
              { label: t("sheet.amount"), value: open.info?.amount && amountBasis(open.info.name) === "oneTime" ? rupees(open.info.amount) : null },
            ]}
          />
          {open.row && (
            <SheetBlock title={t("sheet.progress", { fy: fy(open.row.fiscalYear) })}>
              <DetailList
                rows={[
                  { label: t("tiles.target"), value: n(open.row.targetHouses) },
                  { label: t("tiles.sanctioned"), value: started(open.row) ? n(open.row.sanctioned) : null },
                  { label: t("tiles.completed"), value: started(open.row) ? n(open.row.completed) : null },
                  { label: t("tiles.inProgress"), value: started(open.row) ? n(open.row.inProgress) : null },
                  { label: t("details.allocated"), value: crore(open.row.fundsAllocated) },
                  { label: t("details.released"), value: crore(open.row.fundsReleased) },
                  { label: t("details.spent"), value: crore(open.row.fundsSpent) },
                ]}
              />
            </SheetBlock>
          )}
          <SheetBlock title={t("sheet.howApply")}>
            <p className="ftp-body">{t(`family.${open.family}.apply`)}</p>
            <HowItWorks steps={stepsOf(open.family).map((k) => ({ title: t(`how.${k}.title`), body: t(`how.${k}.body`) }))} />
          </SheetBlock>
          {source && (
            <SheetSmall>
              <span lang="en">{t("sheet.source", { source: source.split("|")[0].trim() })}</span>
              {sourceUrl && (
                <>
                  {" "}
                  <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                    {t("sheet.openSource")}
                  </a>
                </>
              )}
            </SheetSmall>
          )}
        </DetailSheet>
      )}
    </ModulePage>
  );
}

export default function HousingPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const mt = useModuleText();
  return (
    <ModuleErrorBoundary moduleName={mt.label("housing")}>
      <HousingPageInner params={params} />
    </ModuleErrorBoundary>
  );
}
