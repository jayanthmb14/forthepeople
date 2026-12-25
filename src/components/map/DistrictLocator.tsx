/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// Where a district lies in its state: the state's real district outlines
// (DataMeet) with this one in the topic colour. A picture only, nothing to tap. It
// draws nothing when the outlines have no shape for the district.
"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import type { LucideIcon } from "lucide-react";
import { PictureCard } from "@/components/district/ui";
import { geoStyle } from "@/components/map/mapTheme";
import { geoToRegistrySlug, hasStateMap, stateGeoUrl } from "@/lib/geo/aliases";
import { fitMercator } from "@/lib/geo/fit";

const WIDTH = 500;
const HEIGHT = 450;

/** The other districts in the light topic colour, this one full. Nothing here is pressed. */
const still = (here: boolean) => {
  const look = { ...geoStyle(false).default, fill: here ? "var(--hue)" : "color-mix(in srgb, var(--hue-pop) 55%, var(--ftp-surface))", strokeWidth: 1 };
  return { default: look, hover: look, pressed: look };
};

export default function DistrictLocator({ stateSlug, districtSlug, label, icon }: { stateSlug: string; districtSlug: string; label: string; icon: LucideIcon }) {
  const t = useTranslations("map");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [geo, setGeo] = useState<any>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!hasStateMap(stateSlug)) return;
    let gone = false;
    fetch(stateGeoUrl(stateSlug))
      .then((r) => (r.ok ? r.json() : null))
      .then((g) => {
        if (gone) return;
        setGeo(g);
        setFailed(!g);
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
    };
  }, [stateSlug]);

  const fit = useMemo(() => (geo ? fitMercator(geo, WIDTH, HEIGHT, 12) : null), [geo]);
  const isHere = (slug: unknown) => geoToRegistrySlug(stateSlug, String(slug ?? "")) === districtSlug;
  if (!hasStateMap(stateSlug) || failed) return null;
  // The room of the map while it loads, so nothing below it jumps.
  if (!geo || !fit)
    return (
      <PictureCard icon={icon} title={label}>
        <div aria-hidden className="ftp-skeleton" style={{ aspectRatio: `${WIDTH} / ${HEIGHT}`, borderRadius: "var(--ftp-radius-tile)" }} />
      </PictureCard>
    );
  if (!geo.features.some((x: { properties?: { slug?: string } }) => isHere(x.properties?.slug))) return null;

  return (
    <PictureCard icon={icon} title={label}>
      <div role="img" aria-label={label} style={{ pointerEvents: "none" }}>
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ center: fit.center as [number, number], scale: fit.scale }}
          width={WIDTH}
          height={HEIGHT}
          style={{ width: "100%", display: "block" }}
        >
          <Geographies geography={geo}>
            {({ geographies }: { geographies: Array<{ rsmKey: string; properties: Record<string, string> }> }) =>
              geographies.map((g) => <Geography key={g.rsmKey} geography={g} tabIndex={-1} style={still(isHere(g.properties?.slug))} />)
            }
          </Geographies>
        </ComposableMap>
      </div>
      <p className="ftp-label" style={{ fontWeight: 400 }}>{t("credit")}</p>
    </PictureCard>
  );
}
