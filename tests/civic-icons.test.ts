/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */
// The icons of the courts, police, budget, industry, tender and alert lists
// are read from plain words, so the more exact word has to win.
import { describe, expect, it } from "vitest";
import {
  Beaker, Building2, CarFront, Cctv, CloudRain, Droplets, FileText, Gavel, IndianRupee, Landmark, Microscope, Package, Shield,
  ShoppingCart, TrafficCone, TrainFront, Trees, Users, Waves, type LucideIcon,
} from "lucide-react";
import { courtIcon } from "@/app/[locale]/[state]/[district]/courts/_parts/court-icon";
import { stationIcon } from "@/app/[locale]/[state]/[district]/police/_parts/station-icon";
import { budgetIcon } from "@/app/[locale]/[state]/[district]/finance/budget-icon";
import { industryIcon } from "@/app/[locale]/[state]/[district]/industries/industry-icon";
import { GROUP_ICON, LEVEL_LOOK, todoGroup } from "@/app/[locale]/[state]/[district]/alerts/alert-kind";
import { portalIcon, purchaseIcon } from "@/components/tenders/icons";

describe("civic icons", () => {
  it("draws a tender by what is bought", () => {
    const cases: [string, LucideIcon][] = [
      ["Supply of Pigment Red 166", Beaker],
      ["Supply and Installation of Inverted Fluorescence Microscope", Microscope],
      ["Annual Maintenance Contract for Maintenance of Existing Gardens, Trees at Administrative Building", Trees],
      ["Supply of manpower for housekeeping", Users],
      ["Supply, installation and CAMC of IP CCTV system", Cctv],
      ["Procurement of Hydraulic Oil Press Unit", Package],
      ["Expression of interest", FileText],
    ];
    for (const [title, icon] of cases) expect(purchaseIcon(title), title).toBe(icon);
    expect(purchaseIcon("Notice 12", "Water works")).toBe(Droplets);
  });
  it("tells the tender portals apart", () => {
    expect(portalIcon({ name: "Railways e-Procurement (ireps.gov.in)", kind: "central" })).toBe(TrainFront);
    expect(portalIcon({ name: "Government e-Marketplace", kind: "central" })).toBe(ShoppingCart);
    expect(portalIcon({ name: "Central Public Procurement Portal", kind: "central" })).toBe(Landmark);
    expect(portalIcon({ name: "Karnataka", kind: "state" })).toBe(Building2);
  });
  it("reads courts, stations and departments", () => {
    expect(courtIcon({ name: "Motor Accident Claims Tribunal", kind: "court" })).toBe(CarFront);
    expect(courtIcon({ name: "Chief Metropolitan Magistrate", kind: "court" })).toBe(Gavel);
    expect(stationIcon("Mandya Traffic Police Station")).toBe(TrafficCone);
    expect(stationIcon("Maddur Police Station")).toBe(Shield);
    expect(budgetIcon("Storm Water Drains")).toBe(CloudRain);
    expect(budgetIcon("Water Supply")).toBe(Droplets);
    expect(budgetIcon("Water Resources")).toBe(Waves);
    expect(budgetIcon("Other")).toBe(IndianRupee);
    expect(industryIcon({ name: "Unknown place", type: null, category: null })).toBeTruthy();
  });
  it("groups warnings, and every group and level has its own icon", () => {
    expect(todoGroup("heavy_rain", "Heavy rain")).toBe("storm");
    expect(todoGroup("weather", "Flood warning")).toBe("flood");
    expect(todoGroup("water_supply", "No water on Sunday")).toBe("water");
    expect(new Set(Object.values(GROUP_ICON)).size).toBe(Object.keys(GROUP_ICON).length);
    expect(new Set(Object.values(LEVEL_LOOK).map((l) => l.icon)).size).toBe(Object.keys(LEVEL_LOOK).length);
  });
});
