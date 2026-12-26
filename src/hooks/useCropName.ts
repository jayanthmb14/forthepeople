/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * A crop's name in the reader's language ("Onion" → "ಈರುಳ್ಳಿ"). A crop we
 * have no checked name for keeps AGMARKNET's own name.
 */
"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { cropKey } from "@/lib/crop-names";

export function useCropName(): (name: string) => string {
  const t = useTranslations("page_crop-names");
  return useCallback(
    (name: string) => {
      const key = `name.${cropKey(name)}`;
      return t.has(key) ? t(key) : name;
    },
    [t],
  );
}
