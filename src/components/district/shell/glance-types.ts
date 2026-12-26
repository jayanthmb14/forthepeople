/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 */

import type { NextElectionLevel } from "@/lib/next-elections";

/** Response of GET /api/data/glance (src/app/api/data/glance/route.ts). */
export interface GlanceData {
  collector: { name: string; role: string } | null;
  /** The district's Lok Sabha MP; `count` > 1 when several constituencies cover it. */
  mp: { name: string; party: string | null; count: number; names: string[] } | null;
  population: { value: number; dataset: string | null; year: number | null; estimate: boolean } | null;
  projects: { active: number; total: number } | null;
  budget: { allocated: number; fiscalYear: string; estimate: boolean } | null;
  election: { level: NextElectionLevel; date: string; yearOnly: boolean; approximate: boolean } | null;
  alerts: { active: number; topSeverity: string | null; topTitle: string | null };
  checkedAt: string;
}
