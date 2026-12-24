/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Every district in the registry has a Hindi and a Kannada name, so the
 * vote page and the place chooser never fall back to English letters.
 */
import { describe, expect, it } from "vitest";
import { placeName } from "@/i18n/place-name";
import { INDIA_STATES } from "@/lib/constants/districts";

describe("district names", () => {
  it.each(["hi", "kn"])("has a name in %s for every district", (locale) => {
    const missing = INDIA_STATES.flatMap((s) => s.districts.filter((d) => /[A-Za-z]/.test(placeName(d, locale))).map((d) => d.slug));
    expect(missing).toEqual([]);
  });
});
