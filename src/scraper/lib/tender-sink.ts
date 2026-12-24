/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// ═══════════════════════════════════════════════════════════
// Where the tender collectors put what they find (no imports from the
// database here, so a dry run never loads it).
//
//   • the real sink (src/scraper/jobs/tender-sink-db.ts) writes Tender,
//     TenderAuthority, TenderScraperRun and a Redis "not ours" list;
//   • the dry-run sink below writes NOTHING anywhere: it remembers what it
//     would have written so scripts/tenders-dry-run.ts can print counts.
// ═══════════════════════════════════════════════════════════

/** One tender, in the shape both collectors (GePNIC portals, institution pages) hand to the sink. */
export interface TenderWrite {
  /** Stored as Tender.sourcePortal (the host). */
  portalHost: string;
  sourceTenderId: string;
  /** Where a reader can open the source (a portal list page or the notice page). */
  sourceUrl: string;
  nitRefNumber: string | null;
  title: string;
  description: string | null;
  workType: string;
  procurementType: string;
  estimatedValueInr: bigint | null;
  tenderFeeInr: bigint | null;
  emdAmountInr: bigint | null;
  publishedAt: Date;
  bidSubmissionStart: Date | null;
  bidSubmissionEnd: Date;
  preBidMeetingAt: Date | null;
  technicalOpeningAt: Date | null;
  numberOfCovers: number | null;
  locationState: string;
  locationDistrict: string;
  locationPincode: string | null;
  contentHash: string;
}

export interface AuthorityWrite {
  shortCode: string;
  name: string;
  authorityType: string;
  state: string;
  district: string;
  websiteUrl: string;
}

/** What one portal's run did; becomes one TenderScraperRun row. */
export interface PortalRunSummary {
  code: string;
  name: string;
  baseUrl: string;
  engineType: "nicgep" | "institution";
  appliesToStates: string[];
  startedAt: Date;
  /** Organisations / pages we tried to read. */
  attempted: number;
  created: number;
  updated: number;
  skipped: number;
  failures: { district: string; error?: string }[];
  budgetExhausted: boolean;
}

export interface TenderSink {
  readonly dryRun: boolean;
  /** Stored tenders of a portal among `ids`: id → closing time (ms). */
  known(host: string, ids: string[]): Promise<Map<string, number>>;
  /** Tender ids of a portal already found not to belong to a district we serve. */
  rejected(host: string, ids: string[]): Promise<Set<string>>;
  reject(host: string, ids: string[]): Promise<void>;
  authority(a: AuthorityWrite): Promise<string>;
  write(authorityId: string, t: TenderWrite, now: Date): Promise<"created" | "updated">;
  /** Mark stored tenders of these portals past their closing date as closed; returns how many. */
  closeExpired(hosts: string[], now: Date): Promise<number>;
  /** Record one portal's run (never throws). */
  recordRun(s: PortalRunSummary): Promise<void>;
}

/** What a dry run would have written. */
export interface DryRunReport {
  authorities: Map<string, AuthorityWrite>;
  tenders: Array<{ authorityShortCode: string; t: TenderWrite }>;
  rejected: Array<{ host: string; id: string }>;
  runs: PortalRunSummary[];
}

/** A sink that writes nothing; everything is kept in memory. Reads see only this run's own findings. */
export function createDryRunSink(): TenderSink & { report: DryRunReport } {
  const report: DryRunReport = { authorities: new Map(), tenders: [], rejected: [], runs: [] };
  return {
    dryRun: true,
    report,
    async known() {
      return new Map();
    },
    async rejected() {
      return new Set();
    },
    async reject(host, ids) {
      for (const id of ids) report.rejected.push({ host, id });
    },
    async authority(a) {
      report.authorities.set(a.shortCode, a);
      return a.shortCode;
    },
    async write(authorityId, t) {
      report.tenders.push({ authorityShortCode: authorityId, t });
      return "created";
    },
    async closeExpired() {
      return 0;
    },
    async recordRun(s) {
      report.runs.push(s);
    },
  };
}
