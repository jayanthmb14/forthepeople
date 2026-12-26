/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// A crop's price as text. Prices come in rupees for 100 kg (a quintal); the
// reader picks 100 kg or 1 kg. A price for 1 kg keeps its paise below ₹100
// (₹24.50, never ₹25).
"use client";

import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/client";

export type CropUnit = "kg" | "quintal";

/** "Mandya APMC" → "Mandya", "Mumbai- Fruit Market" → "Mumbai Fruit": the words around it say "market". */
export function marketPlace(market: string): string {
  return market.replace(/\bAPMC\b/gi, " ").replace(/\bMarket\s*$/i, " ").replace(/-\s*/g, " ").replace(/\s+/g, " ").trim() || market;
}

export function useCropMoney(unit: CropUnit) {
  const t = useTranslations("page_crops");
  const f = useFormat();
  const dp = (quintal: number) => {
    if (unit === "quintal") return Math.round(quintal);
    return quintal < 10_000 ? Math.round(quintal) / 100 : Math.round(quintal / 100);
  };
  const rupees = (n: number) => {
    const digits = Number.isInteger(n) ? 0 : 2;
    return f.number(n, { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits });
  };
  return { dp, rupees, perUnit: (quintal: number) => t("pricePer", { price: rupees(dp(quintal)), unit }) };
}
