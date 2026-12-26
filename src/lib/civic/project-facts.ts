/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════════════════
//  Project facts — plain answers about one infrastructure project
// ═══════════════════════════════════════════════════════════════════════
//  Pure helpers (no React, no database) used by the Projects page and
//  safe to unit test (tests/project-facts.test.ts):
//
//    projectStage(status)   the ~45 status spellings in the database →
//                           announced | approved | building | completed |
//                           stalled | cancelled
//    projectKind(cat, name) the ~90 category spellings → one short closed
//                           list (road, rail, metro, water, …)
//    projectName(name)      a stored headline as a short project name
//    isRecordKeeping(u)     our own bookkeeping rows among the news updates
//    isNonProject(p)        a clear, safe rule for rows that are news
//                           items, not building work (a road RENAMING, a
//                           one-day railway MAINTENANCE BLOCK)
//    realProjects(rows)     the rows without news items and doubles
//    stageCounts(rows)      how many are being built, planned, completed …
//    projectPoints(p, all)  our own helpful points, computed only from the
//                           row: deadline passed, budget revised, no news
//                           for N days, progress not reported, only one
//                           source, may be the same as another row
//
//  Nothing here invents a figure: a point appears only when the data
//  needed for it is present.

import { PARTY_COLORS } from "@/lib/constants/party-colors";

export type ProjectStage = "announced" | "approved" | "building" | "completed" | "stalled" | "cancelled";

export type ProjectKind =
  | "road"
  | "bridge"
  | "metro"
  | "rail"
  | "airport"
  | "port"
  | "water"
  | "sewage"
  | "power"
  | "housing"
  | "health"
  | "education"
  | "parks"
  | "industry"
  | "city"
  | "other";

/** The fields these helpers read. InfraProject rows from the API fit it. */
export interface ProjectLike {
  id?: string;
  name: string;
  category?: string | null;
  status?: string | null;
  description?: string | null;
  budget?: number | null;
  originalBudget?: number | null;
  revisedBudget?: number | null;
  costOverrunPct?: number | null;
  expectedEnd?: string | Date | null;
  originalEndDate?: string | Date | null;
  revisedEndDate?: string | Date | null;
  lastNewsAt?: string | Date | null;
  lastVerifiedAt?: string | Date | null;
  progressPct?: number | null;
  delayMonths?: number | null;
  sourceUrls?: unknown;
  updates?: Array<{ date?: string | Date | null; newsUrl?: string | null }> | null;
}

const DAY = 86_400_000;

function toTime(v: string | Date | null | undefined): number | null {
  if (!v) return null;
  const t = v instanceof Date ? v.getTime() : new Date(v).getTime();
  return Number.isFinite(t) ? t : null;
}

// ─────────────────────────────────────────────────────────────────────
//  Stage
// ─────────────────────────────────────────────────────────────────────

/** Any status spelling → one of six stages. Unknown or empty → "announced". */
export function projectStage(raw: string | null | undefined): ProjectStage {
  const s = (raw ?? "").trim().toUpperCase().replace(/[^A-Z]+/g, "_").replace(/^_|_$/g, "");
  if (!s) return "announced";
  if (/CANCEL|SCRAP|SHELV|DROPPED|WITHDRAWN|ABANDON/.test(s)) return "cancelled";
  if (/^(COMPLETED?|INAUGURATED|COMMISSIONED|OPERATIONAL|OPENED|DONE|FINISHED)$/.test(s)) return "completed";
  if (/STALL|HALT|SUSPEND|ON_HOLD|STUCK/.test(s)) return "stalled";
  if (
    /UNDER_CONSTRUCTION|IN_PROGRESS|ONGOING|^ACTIVE$|ON_TRACK|ADVANCING|UNDER_IMPLEMENTATION|NEARS_COMPLETION|PARTIALLY_OPERATIONAL|^DELAYED$|DEADLINE_UPDATED|WORK_STARTED|UNDER_WAY|UNDERWAY/.test(s)
  )
    return "building";
  if (/^APPROVED|SANCTION|TENDER|AWARDED|^FUNDED/.test(s)) return "approved";
  return "announced";
}

/** Sort order for "being built first": building, stalled, approved, announced, completed, cancelled. */
export const STAGE_ORDER: Record<ProjectStage, number> = {
  building: 0,
  stalled: 1,
  approved: 2,
  announced: 3,
  completed: 4,
  cancelled: 5,
};

// ─────────────────────────────────────────────────────────────────────
//  Kind (category)
// ─────────────────────────────────────────────────────────────────────

const KIND_RULES: Array<[ProjectKind, RegExp]> = [
  ["airport", /\b(airport|aviation|terminal\s*\d|runway)\b/],
  ["port", /\b(port|harbou?r|jetty)\b/],
  ["metro", /\b(metro|rrts|rapid\s*transit)\b/],
  ["rail", /\b(rail|railways?|train|trains|bullet\s*train|suburban)\b/],
  ["bridge", /\b(bridge|bridges|flyovers?|over\s*bridge|overbridge|underpass|rob|fob|interchange|setu|sea\s*link)\b/],
  ["city", /\b(bus|buses|bus\s*fleet|truck\s*terminal|e-?autos?|ev\s*autos?)\b/],
  ["sewage", /\b(sewage|sewer|stp|drains?|drainage|sanitation|waste|landfill|stormwater|flood)\b/],
  ["industry", /\b(industr\w*|factory|manufactur\w*|it\s*(park|city|region|investment|infrastructure|hub)|logistics|market|pharma|textile|investment)\b/],
  ["parks", /\b(parks?|gardens?|heritage|tourism|museum|memorial|stadium|sports?|culture|cultural|entertainment|wetlands?|safari|beautification)\b/],
  ["water", /\b(water|jjm|irrigation|dam|canal|desalination|river|riverfront|pipeline|lake|lakes)\b/],
  ["power", /\b(power|electric\w*|energy|gas|cng|lng|fuel|solar|street\s*lights?|ev)\b/],
  ["housing", /\b(housing|pmay|township|slum|flats|homes|2bhk)\b/],
  ["health", /\b(health\w*|hospitals?|medical|clinics?|aiims|medcity|oxygen)\b/],
  ["education", /\b(education|schools?|colleges?|university|classrooms?)\b/],
  ["road", /\b(roads?|highways?|expressway|freeway|bypass|ring\s*road|corridor|traffic|nh[-\s]?\d+|sh[-\s]?\d+|link\s*road)\b/],
  ["city", /\b(smart\s*city|urban|governance|planning|building|cctv|safe\s*city|fire|emergency|telecom|wi-?fi|bus\s*shelter|convention|mandapam|parliament|command|transport\s*hub|supercomputer)\b/],
];

function kindFrom(text: string): ProjectKind | null {
  const s = text.toLowerCase().replace(/[_/&]+/g, " ");
  for (const [kind, re] of KIND_RULES) if (re.test(s)) return kind;
  return null;
}

/**
 * Category spelling → one closed list. When the category says nothing
 * useful ("Other", "Mega Project", "Infrastructure Corridor"), the
 * project name decides; otherwise "other".
 */
export function projectKind(category: string | null | undefined, name?: string | null): ProjectKind {
  // "18 Namo Oxygen Parks" (Delhi) are parks; the row is filed under "Hospital".
  if (/\boxygen\s+parks?\b/i.test(name ?? "")) return "parks";
  const generic =
    !category ||
    /^(other|others|mega\s*project|misc\w*|general|environment|infrastructure(\s*corridor)?|urban\s*infrastructure|transport)$/i.test(category.trim());
  const fromCategory = generic ? null : kindFrom(category);
  if (fromCategory) return fromCategory;
  const fromName = name ? kindFrom(name) : null;
  return fromName ?? "other";
}

// ─────────────────────────────────────────────────────────────────────
//  Rows that are not building projects
// ─────────────────────────────────────────────────────────────────────

/**
 * A clear, safe rule, on the NAME only: a renaming ("Donald Trump Avenue
 * Renaming") or a railway maintenance block is a news item, not a
 * construction project. Anything less clear stays on the page.
 */
export const NON_PROJECT_RE = /\b(renam(e|ed|es|ing)|maintenance\s+block)\b/i;

/**
 * Tidying up for a visitor is an event, not a public project: Mandya's
 * "road facelift" came from one report about a former U.S. President's
 * visit (Dec 2026 audit).
 */
const FOR_A_VISIT_RE = /\b(upcoming|planned|scheduled)\s+visit\s+(of|by)\b/i;

export function isNonProject(p: Pick<ProjectLike, "name" | "description">): boolean {
  return NON_PROJECT_RE.test(p.name ?? "") || FOR_A_VISIT_RE.test(p.description ?? "");
}

const DONE_NOUN: Record<string, string> = { upgraded: "upgrade", widened: "widening", expanded: "expansion", redeveloped: "redevelopment" };

/**
 * Some rows carry a news headline as their name ("Mandya railway station
 * to be upgraded; additional railway station planned for Maddur"). The
 * page shows the first project named, as a name: "Mandya railway station
 * upgrade". The description holds the rest; any other name is unchanged.
 */
export function projectName(name: string): string {
  const cut = /^([^(;]+);\s/.exec(name);
  const first = (cut ? cut[1] : name).trim();
  // "… — PPP" says how it is built (isPpp), not what it is called; a dash joins as a colon.
  const plain = first.replace(/\s*[—–-]\s*PPP$/i, "").replace(/\s+—\s+/g, ": ");
  return plain.replace(/^(.+?)\s+to be (upgraded|widened|expanded|redeveloped)$/i, (_, what: string, done: string) => `${what} ${DONE_NOUN[done.toLowerCase()]}`);
}

/** The name says a company and the government build it together ("… — PPP"). */
export function isPpp(name: string): boolean {
  return /\bPPP\b/.test(name);
}

/**
 * An update that is our own record keeping ("Initial record for …",
 * "Manual research filled 5 missing fields"), not news about the project.
 */
export function isRecordKeeping(u: { updateType?: string | null; newsUrl?: string | null; headline?: string | null }): boolean {
  return (
    /^(SEED|MANUAL_RESEARCH|AI_ENRICHMENT|ADMIN_EDIT)$/.test(u.updateType ?? "") ||
    /^(admin-panel|seed-data|manual-research|ai-enrichment)$/.test(u.newsUrl ?? "") ||
    /^(initial record for|manual research filled|seed (enrichment|record)|new project seeded)/i.test(u.headline ?? "")
  );
}

// ─────────────────────────────────────────────────────────────────────
//  Dates and money
// ─────────────────────────────────────────────────────────────────────

/** The date the work is due to finish: revised, else original, else expected. */
export function finishDate(p: ProjectLike): string | Date | null {
  return p.revisedEndDate ?? p.originalEndDate ?? p.expectedEnd ?? null;
}

/** The newest information of any kind: a news report, our own check, or a tracked update. */
export function lastUpdateAt(p: ProjectLike): number | null {
  const times = [toTime(p.lastNewsAt), toTime(p.lastVerifiedAt), ...(p.updates ?? []).map((u) => toTime(u.date ?? null))].filter(
    (t): t is number => t !== null,
  );
  return times.length ? Math.max(...times) : null;
}

/** Whole days since a time (0 = today). */
export function daysAgo(time: number | null, now: number = Date.now()): number | null {
  return time === null ? null : Math.max(0, Math.floor((now - time) / DAY));
}

/** Latest reported budget in rupees: revised, else original, else the plain budget. */
export function budgetNow(p: ProjectLike): number | null {
  const v = p.revisedBudget ?? p.originalBudget ?? p.budget ?? null;
  return v !== null && Number.isFinite(v) && v > 0 ? v : null;
}

/**
 * Change from the first to the latest budget, worked out from the two
 * budgets themselves when both are known. The stored costOverrun /
 * costOverrunPct are not trusted: the news sync set them from any figure
 * an article printed (one off by 10×), and they went stale when a budget
 * was corrected — Namma Metro Phase 2A/2B showed "+298%" with the same
 * budget on every field (Sept 2026 audit).
 */
export function budgetChange(p: ProjectLike): { amount: number; pct: number } | null {
  const first = p.originalBudget ?? null;
  const now = p.revisedBudget ?? null;
  if (first == null || now == null || !Number.isFinite(first) || !Number.isFinite(now) || first <= 0 || now <= 0) return null;
  return { amount: now - first, pct: ((now - first) / first) * 100 };
}

/**
 * Whether a new budget figure can be a revision of the first one. A
 * figure more than 3× or less than half the first is far more often a
 * unit slip (lakh/crore) or a different project in the article than a
 * real revision, so the news sync does not store it.
 */
export function plausibleBudgetRevision(first: number | null | undefined, next: number | null | undefined): boolean {
  if (first == null || next == null || !Number.isFinite(first) || !Number.isFinite(next) || first <= 0 || next <= 0) return false;
  const ratio = next / first;
  return ratio >= 0.5 && ratio <= 3;
}

/**
 * Progress to show: only a reported figure above zero for a project that
 * is being built. "Progress 0%" on an announced project said nothing (the
 * 0 was a default), and "Completed" needs no bar (Dec 2026 audit).
 */
export function shownProgress(p: Pick<ProjectLike, "status" | "progressPct">): number | null {
  if (projectStage(p.status) !== "building") return null;
  const v = p.progressPct ?? null;
  return v !== null && v > 0 && v <= 100 ? Math.round(v) : null;
}

// ─────────────────────────────────────────────────────────────────────
//  Political party
// ─────────────────────────────────────────────────────────────────────

/** Full party names the news extraction writes, besides the short forms in party-colors.ts. */
const PARTY_FULL_NAMES = [
  "Bharatiya Janata Party",
  "Indian National Congress",
  "Aam Aadmi Party",
  "All India Trinamool Congress",
  "Trinamool Congress",
  "AITC",
  "Samajwadi Party",
  "Bahujan Samaj Party",
  "Bharat Rashtra Samithi",
  "Telangana Rashtra Samithi",
  "TRS",
  "Janata Dal (Secular)",
  "Janata Dal (United)",
  "JD(U)",
  "Dravida Munnetra Kazhagam",
  "All India Anna Dravida Munnetra Kazhagam",
  "Nationalist Congress Party",
  "NCP (SP)",
  "Telugu Desam Party",
  "YSR Congress Party",
  "Communist Party of India (Marxist)",
  "Communist Party of India",
  "Shiv Sena (Uddhav Balasaheb Thackeray)",
  "Maharashtra Navnirman Sena",
  "MNS",
  "Rashtriya Janata Dal",
  "Biju Janata Dal",
  "Jharkhand Mukti Morcha",
  "Shiromani Akali Dal",
  "All India Majlis-e-Ittehadul Muslimeen",
];

/** Normalised known party names (short forms from party-colors.ts plus the full names above). */
const KNOWN_PARTIES = new Set(
  [...Object.keys(PARTY_COLORS).filter((k) => !/^n\/a$/i.test(k)), ...PARTY_FULL_NAMES].map((n) => n.trim().toUpperCase()),
);

/**
 * The value when it is a political party, else null. The news extraction
 * wrote agencies, lenders and companies into the party field ("JICA",
 * "Jindal Steel", "Telangana government"), which the page then showed in
 * brackets as if they were a party (Sept 2026 audit).
 */
export function politicalParty(raw: string | null | undefined): string | null {
  const v = raw?.trim();
  if (!v) return null;
  return KNOWN_PARTIES.has(v.toUpperCase()) ? v : null;
}

/**
 * The row's own source links. `sourceUrls` comes in two shapes: a list of
 * URLs, or (hand-researched rows) an object such as
 * { primary: { url, publication }, secondary: { url, publication }, … }.
 */
export function ownSourceLinks(p: Pick<ProjectLike, "sourceUrls">): Array<{ url: string; name: string | null }> {
  const out: Array<{ url: string; name: string | null }> = [];
  const add = (url: unknown, name: unknown) => {
    if (typeof url === "string" && /^https?:\/\//i.test(url.trim())) out.push({ url: url.trim(), name: typeof name === "string" && name.trim() ? name.trim() : null });
  };
  const raw = p.sourceUrls;
  if (Array.isArray(raw)) {
    for (const e of raw) {
      if (typeof e === "string") add(e, null);
      else if (e && typeof e === "object") add((e as { url?: unknown }).url, (e as { publication?: unknown; name?: unknown }).publication ?? (e as { name?: unknown }).name);
    }
  } else if (raw && typeof raw === "object") {
    for (const v of Object.values(raw as Record<string, unknown>)) {
      if (v && typeof v === "object" && !Array.isArray(v)) add((v as { url?: unknown }).url, (v as { publication?: unknown }).publication);
    }
  }
  return out;
}

/** Distinct source links for a row: its own list plus every news update's link. */
export function sourceCount(p: ProjectLike): number {
  const urls = new Set<string>(ownSourceLinks(p).map((l) => l.url));
  for (const u of p.updates ?? []) if (u.newsUrl && /^https?:\/\//i.test(u.newsUrl)) urls.add(u.newsUrl);
  return urls.size;
}

// ─────────────────────────────────────────────────────────────────────
//  Our points
// ─────────────────────────────────────────────────────────────────────

export type ProjectPoint =
  | { kind: "deadlinePassed"; months: number }
  | { kind: "noNews"; days: number }
  | { kind: "noSource" }
  | { kind: "oneSource" }
  | { kind: "maybeSame"; name: string }
  | { kind: "sameDescription"; name: string };

/** News older than this many days earns "No news for N days". */
export const NO_NEWS_DAYS = 90;

const STOP = new Set(["the", "and", "of", "to", "in", "at", "for", "a", "an", "project", "projects", "scheme", "new", "with", "from", "on", "by", "km"]);
const ROMAN: Record<string, string> = { i: "1", ii: "2", iii: "3", iv: "4", v: "5" };

function tokens(text: string | null | undefined): Set<string> {
  const out = new Set<string>();
  for (const w of (text ?? "").toLowerCase().split(/[^a-z0-9]+/)) {
    if (!w || STOP.has(w)) continue;
    out.add(ROMAN[w] ?? w);
  }
  return out;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return both / (a.size + b.size - both);
}

/**
 * Another row in the same list that looks like the same project (nearly
 * the same name), or that carries the same description (usually a
 * copy-paste error, so one of the two descriptions is wrong).
 */
export function lookalike(p: ProjectLike, all: ProjectLike[]): { kind: "maybeSame" | "sameDescription"; name: string } | null {
  const name = tokens(p.name);
  const desc = tokens(p.description);
  for (const o of all) {
    if (o === p || (p.id && o.id === p.id)) continue;
    if (name.size >= 2 && jaccard(name, tokens(o.name)) >= 0.8) return { kind: "maybeSame", name: o.name };
    const od = tokens(o.description);
    if (desc.size >= 6 && od.size >= 6 && jaccard(desc, od) >= 0.75) return { kind: "sameDescription", name: o.name };
  }
  return null;
}

/** Same work under two names: the name without its bracketed part and the word "rail". */
function sameWorkKey(name: string): string | null {
  const t = tokens(name.replace(/\([^)]*\)/g, " "));
  t.delete("rail");
  return t.size >= 3 ? [...t].sort().join(" ") : null;
}

const filledFacts = (p: ProjectLike): number =>
  [p.description, budgetNow(p), finishDate(p), p.progressPct].filter((v) => v !== null && v !== undefined && v !== "").length + sourceCount(p);

/**
 * The rows that are projects, each once: news items are left out, and a
 * project stored under two names ("Chennai Metro Phase 2 (3 corridors)"
 * and "Chennai Metro Rail Phase II") is one row, the fuller one, with the
 * newest news date and the news updates of both.
 */
export function realProjects<T extends ProjectLike>(rows: readonly T[]): T[] {
  const out: T[] = [];
  const at = new Map<string, number>();
  for (const row of rows) {
    if (isNonProject(row)) continue;
    const key = sameWorkKey(row.name ?? "");
    const seen = key === null ? undefined : at.get(key);
    if (seen === undefined) {
      if (key !== null) at.set(key, out.length);
      out.push(row);
      continue;
    }
    const other = out[seen];
    const [keep, drop] = filledFacts(row) > filledFacts(other) ? [row, other] : [other, row];
    const newer = (toTime(drop.lastNewsAt) ?? 0) > (toTime(keep.lastNewsAt) ?? 0);
    out[seen] = {
      ...keep,
      lastNewsAt: newer ? drop.lastNewsAt : keep.lastNewsAt,
      updates: keep.updates || drop.updates ? [...(keep.updates ?? []), ...(drop.updates ?? [])] : keep.updates,
    };
  }
  return out;
}

/** The order of the stages in every bar and legend: what is done, then what is on its way. */
export const STAGE_BAR = ["completed", "building", "stalled", "planned", "cancelled"] as const;

/** How many projects stand where. Every row is in exactly one of the first five. */
export function stageCounts(projects: ReadonlyArray<Pick<ProjectLike, "status">>): {
  building: number;
  stalled: number;
  planned: number;
  completed: number;
  cancelled: number;
} {
  const n = { building: 0, stalled: 0, planned: 0, completed: 0, cancelled: 0 };
  for (const p of projects) {
    const s = projectStage(p.status);
    n[s === "announced" || s === "approved" ? "planned" : s]++;
  }
  return n;
}

/**
 * Our own points about a project, most useful first. Each one needs its
 * data: no finish date → no "deadline passed"; no budgets → no "revised".
 */
export function projectPoints(p: ProjectLike, all: ProjectLike[] = [], now: number = Date.now()): ProjectPoint[] {
  const out: ProjectPoint[] = [];
  const stage = projectStage(p.status);
  const open = stage !== "completed" && stage !== "cancelled";

  const due = toTime(finishDate(p));
  if (open && due !== null && due < now) {
    out.push({ kind: "deadlinePassed", months: Math.max(1, Math.round((now - due) / (30.44 * DAY))) });
  }

  const news = toTime(p.lastNewsAt);
  const days = news === null ? null : daysAgo(news, now);
  if (stage !== "cancelled" && days !== null && days > NO_NEWS_DAYS) out.push({ kind: "noNews", days });
  const sources = sourceCount(p);
  if (sources < 2) out.push({ kind: sources === 0 ? "noSource" : "oneSource" });

  const look = all.length ? lookalike(p, all) : null;
  if (look) out.push(look);

  return out;
}

/**
 * True when the work is behind: stopped, reported late, or past a finish
 * date, the first one counts too (drives the "late" count).
 */
export function isLate(p: ProjectLike, now: number = Date.now()): boolean {
  const stage = projectStage(p.status);
  if (stage === "stalled") return true;
  if (stage === "completed" || stage === "cancelled") return false;
  if ((p.delayMonths ?? 0) > 0 || /^DELAYED$/i.test((p.status ?? "").trim())) return true;
  return [p.originalEndDate, finishDate(p)].some((d) => (toTime(d) ?? now) < now);
}
