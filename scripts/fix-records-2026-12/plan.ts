/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * What scripts/fix-records-2026-12.ts may do with one row, decided without a
 * database. Tested in tests/fix-records-2026-12.test.ts.
 */
import { COURTSTAT_SOURCE_PREFIX } from "../../src/lib/courts/snapshot";
import { SEEDED_RAINFALL_LAST_YEAR, SEEDED_RAINFALL_SOURCES, VERIFIED_PANCHAYAT_SOURCES } from "../../src/lib/data-filters";

export type Row = Record<string, unknown>;

export interface Fix {
  table: string;
  /** id and the row's natural key; `district` is the district's slug. An insert has no id. */
  match: Row & { id?: string; district?: string; districtId?: string };
  /** The values seen when the row was checked. */
  before?: Row;
  set?: Row;
  insert?: Row;
  hide?: true;
  sources: { url: string; says?: string; date?: string }[];
  note?: string;
  confidence: string;
  checkedOn: string;
}

interface TableRule {
  /** The only fields a correction may write. */
  fields: readonly string[];
  /** Fields that name a new row; needed only where rows are added. */
  key?: readonly string[];
  /** Fields that belong to the old name: emptied when `name` changes. */
  ofName?: readonly string[];
  /**
   * How a row leaves the site: `active` is set to false; or a filter in
   * src/lib/data-filters.ts already keeps it out (`filtered`); or it is deleted.
   */
  hide?: "active" | "delete";
  filtered?: (row: Row) => boolean;
}

const SEAT = ["districtId", "year", "electionType", "constituency"] as const;

export const TABLES: Readonly<Record<string, TableRule>> = {
  Leader: {
    fields: ["name", "nameLocal", "role", "since", "source", "active", "lastVerifiedAt", "roleDescription", "photoUrl", "phone", "email"],
    ofName: ["nameLocal", "photoUrl", "photoLicense", "phone", "email"],
    hide: "active",
  },
  ElectionResult: {
    fields: [...SEAT, "winnerName", "winnerParty", "winnerVotes", "runnerUpName", "runnerUpParty", "runnerUpVotes", "totalVoters", "votesPolled", "turnoutPct", "margin", "source"],
    key: SEAT,
    hide: "delete",
  },
  ElectionEvent: { fields: ["lastHeld"] },
  InfraProject: {
    fields: ["name", "category", "status", "description", "source", "sourceUrls", "executingAgency", "announcedBy", "announcedByRole", "party", "budget", "originalBudget", "revisedBudget", "fundsReleased", "progressPct", "completionDate"],
    ofName: ["nameLocal"],
    hide: "delete",
  },
  Taluk: {
    fields: ["name", "nameLocal", "slug", "tagline", "taglineLocal", "population", "area", "villageCount"],
    key: ["districtId", "slug"],
    hide: "delete",
  },
  District: { fields: ["talukCount"] },
  FamousPersonality: { fields: ["name", "bio", "notable", "wikiUrl", "birthPlace"], ofName: ["nameLocal"], hide: "active" },
  Scheme: { fields: ["active"], hide: "active" },
  TrainSchedule: { fields: ["active"], hide: "active" },
  LocalIndustry: { fields: ["details", "location"], hide: "active" },
  School: { fields: [], hide: "delete" },
  CourtStat: { fields: [], hide: "delete", filtered: (r) => !String(r.source ?? "").startsWith(COURTSTAT_SOURCE_PREFIX) },
  GramPanchayat: { fields: [], hide: "delete", filtered: (r) => !VERIFIED_PANCHAYAT_SOURCES.includes(String(r.source ?? "")) },
  RainfallHistory: {
    fields: [],
    hide: "delete",
    filtered: (r) => SEEDED_RAINFALL_SOURCES.includes(String(r.source ?? "")) && Number(r.year) <= SEEDED_RAINFALL_LAST_YEAR,
  },
};

/** A date without a time zone is UTC, as Prisma stores it. */
const toDate = (s: string) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T00:00:00Z` : /(Z|[+-]\d\d:?\d\d)$/.test(s) ? s : `${s}Z`);

/** JSON with its keys in order: Postgres returns them in its own order. */
const canon = (v: unknown): string =>
  JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

/** Is the stored value the planned one? */
export function same(stored: unknown, planned: unknown): boolean {
  if (stored === null || stored === undefined) return planned === null || planned === undefined;
  if (planned === null || planned === undefined) return false;
  if (stored instanceof Date) return typeof planned === "string" && toDate(planned).getTime() === stored.getTime();
  if (typeof planned === "number") return typeof stored !== "boolean" && Math.abs(Number(stored) - planned) <= 1e-6 * Math.max(1, Math.abs(planned));
  if (typeof planned === "object") return canon(stored) === canon(planned);
  return stored === planned;
}

const DATES = new Set(["lastVerifiedAt", "lastHeld", "completionDate"]);
/** A planned value as Prisma takes it. */
export const toDb = (field: string, v: unknown): unknown => (DATES.has(field) && typeof v === "string" ? toDate(v) : v);

/** Refuse a list that names a table or field this script does not know, or that says two things about one row. */
export function checkList(fixes: readonly Fix[]): void {
  const seen = new Set<string>();
  for (const f of fixes) {
    const at = `${f.table} ${f.match.id ?? JSON.stringify(f.match)}`;
    const rule = Object.hasOwn(TABLES, f.table) ? TABLES[f.table] : undefined;
    if (!rule) throw new Error(`Unknown table: ${at}`);
    if ([f.set, f.insert, f.hide].filter(Boolean).length !== 1) throw new Error(`Needs exactly one of set, insert, hide: ${at}`);
    for (const field of Object.keys(f.set ?? f.insert ?? {})) if (!rule.fields.includes(field)) throw new Error(`Unknown field ${field}: ${at}`);
    if (f.insert) {
      if (!rule.key) throw new Error(`Rows are not added to this table: ${at}`);
      for (const k of rule.key) if ((f.insert[k] ?? f.match[k]) == null || (k in f.insert && k in f.match && f.insert[k] !== f.match[k])) throw new Error(`Unclear ${k}: ${at}`);
    } else {
      if (!f.match.id || Object.keys(f.match).length < 2) throw new Error(`Needs an id and a natural key: ${at}`);
      if (f.hide && !rule.hide) throw new Error(`Rows of this table are not hidden: ${at}`);
      for (const field of Object.keys(f.set ?? {})) if (!f.before || !(field in f.before)) throw new Error(`No recorded value for ${field}: ${at}`);
    }
    if (!f.sources.length && !f.note) throw new Error(`No source and no reason: ${at}`);
    const key = `${f.table}|${f.match.id ?? rule.key!.map((k) => f.insert![k] ?? f.match[k]).join("|")}`;
    if (seen.has(key)) throw new Error(`Two corrections for one row: ${at}`);
    seen.add(key);
  }
}

export type Decision =
  | { do: "update"; data: Row }
  | { do: "insert"; data: Row }
  | { do: "delete" }
  /** Nothing to write: the new value is there, the row is gone, or a filter keeps it off the site. */
  | { do: "done" | "gone" | "filtered" }
  /** The row is not the one that was checked, or something needs it: left alone and reported. */
  | { do: "skip"; why: string };

/**
 * What to do for one correction. `row` is the stored row with that id (for an
 * insert: the row with that natural key), `district` the slug of its district,
 * `usedBy` what would lose its parent if the row were deleted.
 */
export function decide(f: Fix, row: Row | null, district: string | null, usedBy: Readonly<Record<string, number>> = {}): Decision {
  const rule = TABLES[f.table];
  if (f.match.district !== undefined && district !== f.match.district) {
    if (row || f.insert) return { do: "skip", why: `belongs to ${district ?? "no known district"}, expected ${f.match.district}` };
  }
  if (f.insert) {
    if (!row) return { do: "insert", data: { ...Object.fromEntries((rule.key ?? []).map((k) => [k, f.match[k]])), ...f.insert } };
    const other = Object.keys(f.insert).filter((k) => !same(row[k], f.insert![k]));
    return other.length ? { do: "skip", why: `a row with this name exists with another ${other.join(", ")}` } : { do: "done" };
  }
  if (!row) return f.hide ? { do: "gone" } : { do: "skip", why: "no row with this id" };

  const before = f.before ?? {};
  const set: Row = f.set ?? (rule.hide === "active" ? { active: false } : {});
  const known = (k: string) => k in before || k in f.match;
  const old = (k: string) => (k in before ? before[k] : f.match[k]);
  const moved = [...new Set([...Object.keys(f.match).filter((k) => k !== "id" && k !== "district"), ...Object.keys(before), ...Object.keys(set)])]
    .filter((k) => known(k) && !same(row[k], old(k)) && !(k in set && same(row[k], set[k])));
  if (moved.length) return { do: "skip", why: `changed since the check: ${moved.join(", ")}` };

  if (f.hide && rule.hide === "delete") {
    if (rule.filtered?.(row)) return { do: "filtered" };
    const users = Object.entries(usedBy).filter(([, n]) => n > 0).map(([t, n]) => `${n} ${t}`);
    return users.length ? { do: "skip", why: `still used by ${users.join(", ")}` } : { do: "delete" };
  }

  const data: Row = Object.fromEntries(Object.entries(set).filter(([k, v]) => !same(row[k], v)));
  if ("name" in data) for (const k of rule.ofName ?? []) if (!(k in set) && row[k] != null) data[k] = null;
  return Object.keys(data).length ? { do: "update", data } : { do: "done" };
}
