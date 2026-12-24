/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Where a district lies in its state: the state's real district outlines
// (DataMeet) with this one coloured. A picture only, nothing to tap. It
// draws nothing when the outlines have no shape for the district.
"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { geoStyle } from "@/components/map/mapTheme";
import { geoToRegistrySlug, hasStateMap, stateGeoUrl } from "@/lib/geo/aliases";
import { fitMercator } from "@/lib/geo/fit";

const WIDTH = 500;
const HEIGHT = 450;

export default function DistrictLocator({ stateSlug, districtSlug, label }: { stateSlug: string; districtSlug: string; label: string }) {
  const t = useTranslations("map");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [geo, setGeo] = useState<any>(null);

  useEffect(() => {
    if (!hasStateMap(stateSlug)) return;
    let gone = false;
    fetch(stateGeoUrl(stateSlug))
      .then((r) => (r.ok ? r.json() : null))
      .then((g) => {
        if (!gone) setGeo(g);
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [stateSlug]);

  const fit = useMemo(() => (geo ? fitMercator(geo, WIDTH, HEIGHT, 12) : null), [geo]);
  const isHere = (slug: unknown) => geoToRegistrySlug(stateSlug, String(slug ?? "")) === districtSlug;
  if (!geo || !fit || !geo.features.some((x: { properties?: { slug?: string } }) => isHere(x.properties?.slug))) return null;

  return (
    <figure className="ftp-card" style={{ margin: 0, padding: 16 }}>
      <div role="img" aria-label={label} style={{ pointerEvents: "none" }}>
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ center: fit.center as [number, number], scale: fit.scale }}
          width={WIDTH}
          height={HEIGHT}
          style={{ width: "100%", maxHeight: 420, display: "block" }}
        >
          <Geographies geography={geo}>
            {({ geographies }: { geographies: Array<{ rsmKey: string; properties: Record<string, string> }> }) =>
              geographies.map((g) => <Geography key={g.rsmKey} geography={g} tabIndex={-1} style={geoStyle(isHere(g.properties?.slug))} />)
            }
          </Geographies>
        </ComposableMap>
      </div>
      <figcaption style={{ marginTop: 8, fontSize: 14, lineHeight: "20px" }}>
        {label}
        <span style={{ display: "block", fontSize: 13, color: "var(--ftp-text-2)" }}>{t("credit")}</span>
      </figcaption>
    </figure>
  );
}
