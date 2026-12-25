/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

import { describe, expect, it } from "vitest";
import { rolePieces } from "@/lib/role-title";

describe("rolePieces", () => {
  it("names the posts of a district and leaves its own name out", () => {
    expect(rolePieces("Deputy Commissioner, Mandya", "mandya")).toEqual([{ post: "dc", text: null }]);
    expect(rolePieces("Superintendent of Police, Mysuru District", "mysuru")).toEqual([{ post: "sp", text: null }]);
    expect(rolePieces("Deputy Commissioner, Bengaluru Urban", "bengaluru-urban")).toEqual([{ post: "dc", text: null }]);
    expect(rolePieces("MLA, Srirangapatna", "mandya")).toEqual([{ post: "mla", text: null }]);
  });

  it("keeps the place when it is not the page's district", () => {
    expect(rolePieces("Collector, Mumbai Suburban (IAS)", "mumbai")).toEqual([{ post: "collector", text: "Mumbai Suburban" }]);
    expect(rolePieces("Commissioner of Police, Pimpri-Chinchwad", "pune")).toEqual([{ post: "cp", text: "Pimpri-Chinchwad" }]);
  });

  it("reads two posts of one person and keeps what it does not know", () => {
    expect(rolePieces("Union Minister for Heavy Industries & Steel; MP, Mandya", "mandya")).toEqual([
      { post: null, text: "Union Minister for Heavy Industries & Steel" },
      { post: "mp", text: null },
    ]);
    expect(rolePieces("Deputy Chief Minister of Maharashtra (Guardian Minister, Pune)", "pune").map((p) => p.post)).toEqual(["deputyCm", "ministerInCharge"]);
  });

  it("never takes a lower or other post for the head", () => {
    for (const role of ["Additional Divisional Commissioner, Pune Division", "Additional Municipal Commissioner (Estate), Pune Municipal Corporation", "Deputy Commissioner of Police, Zone 1", "Metropolitan Commissioner, MMRDA (IAS)", "Commissioner of Police, Bengaluru City (Chief Commissioner)"]) {
      expect(rolePieces(role, "pune").every((p) => p.post === null)).toBe(true);
    }
  });
});
