/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
*/

// District map: which taluks the district has, and where they are.
//
//   title → one sentence → the map beside the list of taluks. A shape and a
//   card both open the taluk's page. When our boundary file does not cover
//   every taluk, one line says so and the list carries on alone.
//
// No village count: we have no official village list yet (SHOW_VILLAGES in
// src/lib/data-filters.ts). People and area appear on a card only when the
// API sends them (SHOW_TALUK_FIGURES).
"use client";
import { use, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Map as MapIcon } from "lucide-react";
import { useTaluks, useOverview } from "@/hooks/useRealtimeData";
import { Card, EmptyState, LoadingShell, ModulePage, PageHeader, Section } from "@/components/district/ui";
import { PageActions } from "@/components/district/page-kit";
import TalukMap from "@/components/map/TalukMap";
import { getStateConfig } from "@/lib/constants/state-config";
import { scriptLang } from "@/lib/utils/script-lang";
import { useDistrictName, useFormat } from "@/i18n/client";

interface GeoJSONCollection {
  type?: string;
  features?: Array<{ type?: string; properties?: Record<string, unknown>; geometry?: unknown }>;
}

type Coverage = { status: "loading" } | { status: "missing" } | { status: "partial"; features: number } | { status: "full" };

/** Does our boundary file (public/geo/<district>-taluks.json) cover every taluk? */
function useCoverage(district: string, talukCount: number): Coverage {
  const [coverage, setCoverage] = useState<Coverage>({ status: "loading" });
  useEffect(() => {
    let cancelled = false;
    fetch(`/geo/${district}-taluks.json`)
      .then(async (r) => {
        if (!r.ok) return null;
        const ct = r.headers.get("content-type") ?? "";
        if (!/json/i.test(ct)) return null;
        return (await r.json()) as GeoJSONCollection;
      })
      .then((geo) => {
        if (cancelled) return;
        const count = geo && Array.isArray(geo.features) ? geo.features.length : 0;
        if (count === 0) setCoverage({ status: "missing" });
        else if (talukCount > 0 && count < talukCount) setCoverage({ status: "partial", features: count });
        else setCoverage({ status: "full" });
      })
      .catch(() => {
        if (!cancelled) setCoverage({ status: "missing" });
      });
    return () => {
      cancelled = true;
    };
  }, [district, talukCount]);
  return coverage;
}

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
  const placeName = useDistrictName(state, district, overview?.name);
  const coverage = useCoverage(district, taluks.length);

  // The sub-district words in the page language (lower case inside sentences).
  const unitOne = tOne.has(subUnit) ? tOne(subUnit) : subUnit;
  const unitMany = tMany.has(subUnitPlural) ? tMany(subUnitPlural) : subUnitPlural;
  const lower = (s: string) => s.toLocaleLowerCase(locale);
  const unitWord = isUrban ? lower(t("zone")) : lower(unitOne);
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
        <Section title={isUrban ? t("mapSectionUrban") : t("mapSection", { unit: unitOne })}>
          {coverage.status === "loading" ? (
            <LoadingShell rows={2} />
          ) : coverage.status === "full" ? (
            <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(min(420px, 100%), 1fr))", alignItems: "start" }}>
              <Card padding={12}>
                <TalukMap
                  locale={locale}
                  state={state}
                  district={district}
                  taluks={taluks.map((tk) => ({ slug: tk.slug, name: tk.name }))}
                  unitLabel={unitWord}
                />
              </Card>
              {list}
            </div>
          ) : (
            <>
              <p style={{ ...note, marginBottom: 12 }}>
                {coverage.status === "partial"
                  ? t("coveragePartial", { n: f.number(coverage.features), total: f.number(taluks.length), units: unitsWord })
                  : t("coverageMissing")}
              </p>
              {list}
            </>
          )}
        </Section>
      )}

      <div style={{ marginTop: 28 }}>
        <PageActions locale={locale} district={district} moduleSlug="map" compare={false} />
      </div>
    </ModulePage>
  );
}
