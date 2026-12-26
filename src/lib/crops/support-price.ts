/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// The government's support price (MSP) for a crop, in rupees for 100 kg: the
// price at which government agencies promise to buy it. Only crops whose name
// on AGMARKNET means one support price are here, and only figures read on an
// official page (26 Dec 2026):
//
//   Paddy (common) ₹2,441, wheat ₹2,585   PIB, "PM-AASHA", Aug 2026 (SOURCE)
//   Bajra ₹2,900, tur ₹8,450              All India Radio, 13 May 2026
//
// Jowar (two prices), ragi and maize are left out until read the same way.
// A support price is for one season: it is never set beside an older price.

type Season = { price: number; from: string; to: string };

const KHARIF_2026 = { from: "2026-10-01", to: "2027-09-30" };
const RABI_2026 = { from: "2026-04-01", to: "2027-03-31" };

const PRICES: Record<string, Season> = {
  "paddy (common)": { price: 2441, ...KHARIF_2026 },
  "bajra (pearl millet/cumbu)": { price: 2900, ...KHARIF_2026 },
  "red gram/arhar/tur (whole)": { price: 8450, ...KHARIF_2026 },
  wheat: { price: 2585, ...RABI_2026 },
};

export const SUPPORT_PRICE_SOURCE = "https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/aug/doc2026821965701.pdf";

/** Rupees for 100 kg on that day, or null when we hold no verified figure. */
export function supportPrice(commodity: string, date: string): number | null {
  const s = PRICES[commodity.trim().toLowerCase()];
  const day = date.slice(0, 10);
  return s && day >= s.from && day <= s.to ? s.price : null;
}
