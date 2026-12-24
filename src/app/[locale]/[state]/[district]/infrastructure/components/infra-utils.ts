/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 *
 * Stage and kind of a project (src/lib/civic/project-facts folds the many
 * database spellings into closed lists), and whether its own text names a
 * court case.
 */

import type { InfraProject } from "@/hooks/useRealtimeData";
import { projectKind, projectStage, type ProjectKind, type ProjectStage } from "@/lib/civic/project-facts";

export function stageOf(p: InfraProject): ProjectStage {
  return projectStage(p.status);
}
export function kindOf(p: InfraProject): ProjectKind {
  return projectKind(p.category, p.name);
}

// A court case is said only when the project's own text or its news names
// one, never worked out from the category or status.
const COURT_RE =
  /\b(supreme\s*court|high\s*court|tribunal|stay\s*order|sub[-\s]?judice|court\s*order|halted\s*by\s*court|injunction|writ\s*petition|nclat|ngt)\b/i;
export function hasCourtMention(p: InfraProject): boolean {
  const blob = [p.description, p.cancellationReason, p.name].filter(Boolean).join(" ");
  if (COURT_RE.test(blob)) return true;
  return (p.updates ?? []).some((u) => COURT_RE.test(`${u.headline} ${u.summary ?? ""}`));
}
