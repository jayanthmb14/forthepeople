/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * A source's name in the reader's language: the registry
 * (src/lib/constants/state-config.ts) and the daily checks name sources in
 * English. A name without a translation (IRCTC, MyScheme.gov.in) stays as
 * published. " (read again)" is dropped: the sentence around it says so.
 */
"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { nameKey } from "@/lib/name-key";

export function useSourceName(): (name: string) => string {
  const t = useTranslations("page_source-names");
  return useCallback(
    (name: string) => {
      const plain = name.replace(/ \(read again\)$/, "");
      const key = `name.${nameKey(plain)}`;
      return t.has(key) ? t(key) : plain;
    },
    [t],
  );
}
