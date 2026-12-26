/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The stored petrol and diesel prices, read through Next's data cache so that
// the pages that show them (home, prices) stay statically generated and agree.
import { unstable_cache } from "next/cache";
import { readFuelSnapshot } from "./fuel";
import type { FuelSnapshot } from "@/scraper/lib/fuel-prices";

const cached = unstable_cache(readFuelSnapshot, ["prices-fuel-v1"], { revalidate: 900 });

/** The latest checked prices, or null when there are none. Never throws. */
export async function fuelForPages(): Promise<FuelSnapshot | null> {
  return cached().catch(() => null);
}
