/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

// A big count of people as it is said aloud: "1.24 crore", "18 lakh",
// "9.4 lakh", "42,000". Always beside "about": the exact count stands elsewhere.
"use client";

import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/client";

export function useBigCount() {
  const t = useTranslations("page_population");
  const f = useFormat();
  return (n: number): string => {
    if (n >= 1e7) return t("crore", { n: f.number(n / 1e7, { maximumFractionDigits: 2 }) });
    if (n >= 1e5) return t("lakh", { n: f.number(n / 1e5, { maximumFractionDigits: n >= 1e6 ? 0 : 1 }) });
    const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1);
    return f.number(Math.round(n / step) * step);
  };
}
