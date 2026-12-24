import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { INDIA_STATES } from "@/lib/constants/districts";
import { hasStateMap, stateGeoUrl } from "@/lib/geo/aliases";

describe("state maps", () => {
  it("are asked for only when the file is there, and shown whenever it is", () => {
    const wrong = INDIA_STATES.filter(
      ({ slug }) => existsSync(join(process.cwd(), "public", stateGeoUrl(slug).split("?")[0])) !== hasStateMap(slug),
    ).map((s) => s.slug);
    expect(wrong).toEqual([]);
  });
});
