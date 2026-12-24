/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * A certificate guide's name in the reader's language. The guides are stored
 * in English, some with a local name; ours comes first so the same paper has
 * the same name in every district.
 */
"use client";

import { useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import { nameKey } from "@/lib/name-key";

/** (English name, stored local name) → the name in the page language, or the stored one. */
export function useServiceName(): (name: string, stored?: string | null) => string | null {
  const t = useTranslations("page_service-names");
  const locale = useLocale();
  return useCallback(
    (name, stored) => {
      const key = `name.${nameKey(name)}`;
      return locale !== "en" && t.has(key) ? t(key) : stored ?? null;
    },
    [t, locale],
  );
}
