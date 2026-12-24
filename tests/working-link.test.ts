import { describe, expect, it } from "vitest";
import { workingLink } from "@/lib/working-link";
import { getStateConfig } from "@/lib/constants/state-config";

describe("workingLink", () => {
  it("sends closed official addresses to the office's present site", () => {
    expect(workingLink("pmayg.nic.in")).toBe("https://pmayg.dord.gov.in");
    expect(workingLink("https://nrega.nic.in/")).toBe("https://nrega.dord.gov.in");
    expect(workingLink("https://censusindia.gov.in/nada/index.php/catalog/42571")).toBe("https://censusindia.gov.in");
  });
  it("drops a page that does not exist and keeps every other link", () => {
    expect(workingLink("https://en.wikipedia.org/wiki/Puttaraju")).toBeNull();
    expect(workingLink("https://censusindia.gov.in/nada/index.php/catalog/11310")).toBe("https://censusindia.gov.in/nada/index.php/catalog/11310");
    expect(workingLink(null)).toBeNull();
  });
});

describe("second appeals under the RTI Act", () => {
  it("go to the Central Information Commission in Delhi", () => {
    const delhi = getStateConfig("delhi", "new-delhi");
    expect(delhi?.stateInformationCommission).toBe("Central Information Commission");
    expect(delhi?.rtiPortalUrl).toBe("https://cic.gov.in");
  });
});
