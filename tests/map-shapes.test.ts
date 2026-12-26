/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The district maps once drew taluks as hand-made rectangles (Dec 2026
// audit). No map file may hold such a shape again.

import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const GEO = path.resolve(__dirname, "../public/geo");

describe("map outlines", () => {
  it("are borders, never drawn boxes", () => {
    const boxes: string[] = [];
    for (const file of fs.readdirSync(GEO).filter((f) => f.endsWith(".json"))) {
      const geo = JSON.parse(fs.readFileSync(path.join(GEO, file), "utf8"));
      for (const f of geo.features ?? []) {
        const rings = f.geometry?.type === "MultiPolygon" ? f.geometry.coordinates.map((p: number[][][]) => p[0]) : [f.geometry?.coordinates?.[0] ?? []];
        // A box has two longitudes and two latitudes, and nothing else.
        const points: number[][] = rings.flat();
        if (new Set(points.map((p) => p[0])).size <= 2 && new Set(points.map((p) => p[1])).size <= 2) boxes.push(`${file}: ${f.properties?.name}`);
      }
    }
    expect(boxes).toEqual([]);
  });
});
