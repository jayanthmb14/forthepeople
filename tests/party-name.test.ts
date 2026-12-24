import { describe, expect, it } from "vitest";
import { partyName } from "@/lib/constants/party-colors";

describe("partyName", () => {
  it("gives one name to the spellings of one party", () => {
    expect(["NCP-SP", "SHS", "Shiv Sena (Shinde)", "SHS-UBT", "IND"].map(partyName)).toEqual(["NCP (SP)", "Shiv Sena", "Shiv Sena", "Shiv Sena (UBT)", "Independent"]);
  });
  it("leaves other names, and different parties, as they are", () => {
    expect(["NCP", "BJP", "SP", " INC "].map(partyName)).toEqual(["NCP", "BJP", "SP", "INC"]);
  });
});
