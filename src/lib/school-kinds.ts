/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// The School table mixes three things under one roof: schools, universities
// (8 of Lucknow's 13 rows) and education departments. Its type and level
// words also come in several spellings ("PRIVATE", "CENTRAL_GOVT",
// "Private Unaided"). These helpers sort the rows and give each value one
// key the page can translate (page_schools → kinds.*, stages.*).

export type SchoolKind = "government" | "central" | "aided" | "private";
export type SchoolStage = "primary" | "secondary" | "higherSecondary";

const KINDS: Record<string, SchoolKind> = {
  government: "government",
  aided: "aided",
  "government aided": "aided",
  private: "private",
  "private unaided": "private",
  central: "central",
  "central govt": "central",
  "kendriya vidyalaya": "central",
  navodaya: "central",
};

const STAGES: Record<string, SchoolStage> = {
  primary: "primary",
  secondary: "secondary",
  "high school": "secondary",
  "higher secondary": "higherSecondary",
  "senior secondary": "higherSecondary",
  // Classes 11 and 12 in Karnataka, so a school stage and not a college.
  "pu college": "higherSecondary",
};

const norm = (v: string) => v.trim().toLowerCase().replace(/_/g, " ");

/** Who runs the school, or null for a value we do not know (shown as nothing). */
export function schoolKind(type: string): SchoolKind | null {
  return KINDS[norm(type)] ?? null;
}

/** The highest classes taught, or null for a value we do not know. */
export function schoolStage(level: string): SchoolStage | null {
  return STAGES[norm(level)] ?? null;
}

const HIGHER = new Set(["university", "college", "higher education"]);

/** A university, degree college or institute: not a school. */
export function isHigherEducation(row: { type: string; level: string }): boolean {
  return HIGHER.has(norm(row.level)) || HIGHER.has(norm(row.type));
}

export function splitSchools<T extends { type: string; level: string }>(rows: readonly T[]): { schools: T[]; colleges: T[] } {
  return {
    schools: rows.filter((r) => !isHigherEducation(r)),
    colleges: rows.filter(isHigherEducation),
  };
}
