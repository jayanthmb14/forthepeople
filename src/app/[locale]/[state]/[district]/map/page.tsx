/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
*/

// District map: where the district is in its state, and its taluks.
//
//   title → one sentence → the list of taluks beside the state's district
//   outlines, this district coloured. No taluk shapes: the ones we had were
//   hand-made rectangles, not borders (Dec 2026 audit). They return when we
//   hold official outlines.
//
// No village count: we have no official village list yet (SHOW_VILLAGES in
// src/lib/data-filters.ts). People and area appear on a card only when the
// API sends them (SHOW_TALUK_FIGURES).
"use client";
import { use } from "react";
import { useTranslations } from "next-intl";
import { Map as MapIcon } from "lucide-react";
import { useTaluks, useOverview } from "@/hooks/useRealtimeData";
import { Card, EmptyState, LoadingShell, ModulePage, PageHeader, Section } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";
import DistrictLocator from "@/components/map/DistrictLocator";
import { getStateConfig } from "@/lib/constants/state-config";
import { scriptLang } from "@/lib/utils/script-lang";
import { useDistrictName, useFormat } from "@/i18n/client";

export default function MapPage({ params }: { params: Promise<{ locale: string; state: string; district: string }> }) {
  const { locale, state, district } = use(params);
  const t = useTranslations("page_map");
  const tOne = useTranslations("subUnitOne");
  const tMany = useTranslations("subUnits");
  const f = useFormat();
  const base = `/${locale}/${state}/${district}`;
  const stateConfig = getStateConfig(state, district);
  const subUnit = stateConfig?.subDistrictUnit ?? "Taluk";
  const subUnitPlural = stateConfig?.subDistrictUnitPlural ?? "Taluks";
  const isUrban = stateConfig?.showVillages === false;
  const { data: taluksData, isLoading: taluksLoading } = useTaluks(district, state);
  const { data: overviewData, isLoading: overviewLoading } = useOverview(district, state);

  const taluks = taluksData?.data ?? [];
  const overview = overviewData?.data;
  const isLoading = taluksLoading || overviewLoading;
  const tStates = useTranslations("states");
  const stateName = tStates.has(state) ? tStates(state) : state;
  const placeName = useDistrictName(state, district, overview?.name);

  // The sub-district words in the page language (lower case inside sentences).
  const unitOne = tOne.has(subUnit) ? tOne(subUnit) : subUnit;
  const unitMany = tMany.has(subUnitPlural) ? tMany(subUnitPlural) : subUnitPlural;
  const lower = (s: string) => s.toLocaleLowerCase(locale);
  const unitsWord = isUrban ? t("zonesWord", { n: taluks.length }) : lower(taluks.length === 1 ? unitOne : unitMany);
  const note = { margin: 0, fontSize: 14, lineHeight: "20px", color: "var(--ftp-text-2)" };

  const list = (
    <ul className="ftp-grid" style={{ ["--ftp-grid-min" as string]: "200px", gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
      {taluks.map((tk) => (
        <li key={tk.id}>
          <Card href={`${base}/${tk.slug}`} padding={12} style={{ height: "100%" }}>
            <span style={{ display: "block", fontSize: 16, lineHeight: "22px", fontWeight: 600, color: "var(--ftp-brand)" }}>{tk.name}</span>
            {tk.nameLocal && tk.nameLocal !== tk.name && (
              <span lang={scriptLang(tk.nameLocal) ?? "und"} style={{ ...note, display: "block" }}>{tk.nameLocal}</span>
            )}
            {(tk.population != null || tk.area != null) && (
              <span className="ftp-num" style={{ ...note, display: "block" }}>
                {[
                  tk.population != null ? t("people", { n: f.number(tk.population) }) : null,
                  tk.area != null ? t("areaKm", { n: f.number(tk.area) }) : null,
                ].filter(Boolean).join(" · ")}
              </span>
            )}
          </Card>
        </li>
      ))}
    </ul>
  );

  return (
    <ModulePage>
      <PageHeader
        icon={MapIcon}
        title={t("title")}
        description={
          taluks.length > 0
            ? t(overview?.area ? "simpleArea" : "simple", {
                place: placeName,
                n: f.number(taluks.length),
                units: unitsWord,
                area: f.number(overview?.area ?? 0),
              })
            : undefined
        }
        backHref={base}
      />
      {isLoading && <LoadingShell rows={4} />}

      {!isLoading && taluks.length === 0 && <EmptyState title={t("noTaluks", { place: placeName })} body={t("noTaluksBody")} />}

      {!isLoading && taluks.length > 0 && (
        <Section title={isUrban ? t("mapSectionUrban") : unitMany}>
          <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))", alignItems: "start" }}>
            {list}
            <DistrictLocator stateSlug={state} districtSlug={district} label={t("where", { place: placeName, state: stateName })} />
          </div>
        </Section>
      )}

      <div style={{ marginTop: 28 }}>
        <PageActions locale={locale} district={district} moduleSlug="map" compare={false} />
      </div>
    </ModulePage>
  );
}
