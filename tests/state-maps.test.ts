import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { INDIA_STATES } from "@/lib/constants/districts";
import { geoToRegistrySlug, hasStateMap, stateGeoUrl } from "@/lib/geo/aliases";

describe("state maps", () => {
  it("are asked for only when the file is there, and shown whenever it is", () => {
    const wrong = INDIA_STATES.filter(
      ({ slug }) => existsSync(join(process.cwd(), "public", stateGeoUrl(slug).split("?")[0])) !== hasStateMap(slug),
    ).map((s) => s.slug);
    expect(wrong).toEqual([]);
  });
  it("open a page for every district of Karnataka", () => {
    const map = JSON.parse(readFileSync(join(process.cwd(), "public", stateGeoUrl("karnataka").split("?")[0]), "utf8"));
    const listed = INDIA_STATES.find((s) => s.slug === "karnataka")!.districts.map((d) => d.slug);
    const slugs = map.features.map((f: { properties: { slug: string } }) => geoToRegistrySlug("karnataka", f.properties.slug));
    expect(slugs.filter((x: string) => !listed.includes(x))).toEqual([]);
  });
});
