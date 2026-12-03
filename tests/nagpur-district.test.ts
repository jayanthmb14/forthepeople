/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  INDIA_STATES,
  getActiveDistricts,
  getDistrict,
  getState,
  getTaluk,
  getTotalActiveDistrictCount,
  shownSubUnits,
} from "@/lib/constants/districts";
import { RURAL_SCHEME_DISTRICTS } from "@/lib/constants/dataset-collection";
import { hasNjdgSource, njdgUnitsFor } from "@/lib/courts/sources";
import { DISTRICT_META } from "@/lib/data/district-meta";
import { DISTRICT_HUE } from "@/lib/design/hues";
import { DISTRICT_CENTROIDS } from "@/lib/geo/district-centroids";
import { agmarknetDistrictNames, alertDistrictNames, weatherCityName } from "@/scraper/lib/district-aliases";
import { sourceDistrictNames } from "@/scraper/lib/source-districts";

const root = path.resolve(__dirname, "..");

describe("Nagpur district registration", () => {
  it("registers Nagpur as an active district under Maharashtra with canonical slug", () => {
    const mh = getState("maharashtra");
    expect(mh).toBeDefined();
    expect(mh?.active).toBe(true);

    const nagpur = getDistrict("maharashtra", "nagpur");
    expect(nagpur).toBeDefined();
    expect(nagpur?.name).toBe("Nagpur");
    expect(nagpur?.nameLocal).toBe("नागपूर");
    expect(nagpur?.names?.kn).toBe("ನಾಗ್ಪುರ");
    expect(nagpur?.active).toBe(true);
  });

  it("has no duplicate nagpur district entries across states", () => {
    const matches = INDIA_STATES.flatMap((s) =>
      s.districts.filter((d) => d.slug === "nagpur").map((d) => `${s.slug}/${d.slug}`),
    );
    expect(matches).toEqual(["maharashtra/nagpur"]);
  });

  it("has verified Census 2011 metadata", () => {
    const nagpur = getDistrict("maharashtra", "nagpur")!;
    expect(nagpur.population).toBe(4653570);
    expect(nagpur.area).toBe(9892);
    expect(nagpur.literacy).toBe(88.39);
    expect(nagpur.sexRatio).toBe(951);
    expect(nagpur.talukCount).toBe(14);
    expect(nagpur.villageCount).toBe(1969);
  });

  it("has 14 unique official taluks consistent with talukCount and shownSubUnits", () => {
    const nagpur = getDistrict("maharashtra", "nagpur")!;
    expect(nagpur.taluks).toHaveLength(14);
    const slugs = nagpur.taluks.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(14);
    for (const t of nagpur.taluks) {
      expect(t.nameLocal.length).toBeGreaterThan(0);
      expect(getTaluk("maharashtra", "nagpur", t.slug)).toBeDefined();
    }
    const shown = shownSubUnits("maharashtra", nagpur);
    expect(shown.count).toBe(14);
    expect(shown.taluks).toHaveLength(14);
    expect(shown.missing).toEqual([]);
  });

  it("is included in active district discovery and total active count", () => {
    const mhActive = getActiveDistricts("maharashtra");
    expect(mhActive.some((d) => d.slug === "nagpur")).toBe(true);

    const expectedTotal = INDIA_STATES.reduce(
      (sum, s) => sum + s.districts.filter((d) => d.active).length,
      0,
    );
    expect(getTotalActiveDistrictCount()).toBe(expectedTotal);
    expect(expectedTotal).toBeGreaterThanOrEqual(11);
  });
});

describe("Nagpur GeoJSON and map integration", () => {
  it("has a valid district polygon in maharashtra-districts.json within Nagpur's bbox", () => {
    const geoPath = path.join(root, "public/geo/maharashtra-districts.json");
    const geo = JSON.parse(fs.readFileSync(geoPath, "utf8")) as {
      type: string;
      features: Array<{ properties?: { slug?: string; stateSlug?: string }; geometry: { type: string; coordinates: unknown } }>;
    };
    expect(geo.type).toBe("FeatureCollection");
    const nagpurFeature = geo.features.find((f) => f.properties?.slug === "nagpur");
    expect(nagpurFeature).toBeDefined();
    expect(nagpurFeature?.properties?.stateSlug).toBe("maharashtra");
    expect(["Polygon", "MultiPolygon"]).toContain(nagpurFeature?.geometry.type);

    const coords: Array<[number, number]> = [];
    const walk = (node: unknown) => {
      if (Array.isArray(node) && typeof node[0] === "number" && typeof node[1] === "number") {
        coords.push([node[0], node[1]]);
      } else if (Array.isArray(node)) {
        for (const child of node) walk(child);
      }
    };
    walk(nagpurFeature?.geometry.coordinates);
    expect(coords.length).toBeGreaterThan(20);
    for (const [lng, lat] of coords) {
      expect(lng).toBeGreaterThan(78);
      expect(lng).toBeLessThan(80);
      expect(lat).toBeGreaterThan(20);
      expect(lat).toBeLessThan(22);
    }
  });

  it("has a valid nagpur-taluks.json FeatureCollection stub listing all 14 tehsils", () => {
    const talukGeoPath = path.join(root, "public/geo/nagpur-taluks.json");
    const talukGeo = JSON.parse(fs.readFileSync(talukGeoPath, "utf8")) as {
      type: string;
      _expected_features: number;
      _expected_taluks: string[];
      features: unknown[];
    };
    expect(talukGeo.type).toBe("FeatureCollection");
    expect(talukGeo._expected_features).toBe(14);
    expect(talukGeo._expected_taluks).toHaveLength(14);
    expect(Array.isArray(talukGeo.features)).toBe(true);
  });
});

describe("Nagpur metadata, courts, and collector wiring", () => {
  it("is wired into DISTRICT_META, DISTRICT_HUE, DISTRICT_CENTROIDS, NJDG, and collectors", () => {
    expect(DISTRICT_META.nagpur).toBeDefined();
    expect(DISTRICT_META.nagpur.nativeScript).toBe("नागपूर");
    expect(DISTRICT_HUE.nagpur).toBeDefined();
    expect(DISTRICT_CENTROIDS["maharashtra/nagpur"]).toBeDefined();

    expect(hasNjdgSource("nagpur")).toBe(true);
    expect(njdgUnitsFor("nagpur")).toEqual([{ stateCode: "27~1", distCode: 9, name: "Nagpur" }]);

    expect(weatherCityName("nagpur", "Nagpur")).toBe("Nagpur");
    expect(agmarknetDistrictNames("nagpur", "Nagpur")).toContain("Nagpur");
    expect(alertDistrictNames("nagpur", "Nagpur")).toContain("Nagpur");
    expect(sourceDistrictNames("jjm", "nagpur", "Nagpur")).toContain("Nagpur");
    expect(RURAL_SCHEME_DISTRICTS).toContain("nagpur");
  });
});
