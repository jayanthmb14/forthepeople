/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 *
 * The words and number formats of the projects page, in the reader's
 * language: page_infrastructure for words, useMoney() for rupees,
 * useFormat() for dates (India time). Callers check for a missing value.
 */

"use client";

import { useTranslations } from "next-intl";
import { useFormat } from "@/i18n/client";
import { useMoney } from "@/components/money/useMoney";
import type { ProjectKind, ProjectStage } from "@/lib/civic/project-facts";

export function useInfraText() {
  const t = useTranslations("page_infrastructure");
  const f = useFormat();
  const m = useMoney();
  return {
    t,
    f,
    m,
    /** Closed list of kinds ("road" → "Roads" / "ರಸ್ತೆಗಳು"). */
    kind: (k: ProjectKind): string => t(`v5.kind.${k}`),
    /** Closed list of stages ("building" → "Under construction"). */
    stage: (s: ProjectStage): string => t(`v5.stage.${s}`),
    scope: (scope: string): string => (t.has(`scope.${scope}`) ? t(`scope.${scope}`) : scope),
    /** Rupees as "₹120 Cr" / "₹45 L". */
    inr: (rupees: number): string => m.short(rupees, 0),
    monthYear: (at: string): string => f.date(at, { month: "short", year: "numeric" }),
    fullDate: (at: string): string => f.date(at, { day: "numeric", month: "short", year: "numeric" }),
  };
}
