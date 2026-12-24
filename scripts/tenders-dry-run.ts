/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 *
 * Tender collectors, DRY RUN: reads the live public pages exactly like the
 * cron does (one request per 2.5 s per host) and prints what it WOULD write.
 * It writes nothing: no database, no Redis, no run-log rows (the dry-run sink
 * keeps everything in memory, and the database client is never loaded).
 *
 *   node --import ./scripts/register-alias.mjs --experimental-transform-types \
 *        scripts/tenders-dry-run.ts [--only=etenders.gov.in,wbtenders.gov.in] \
 *        [--institutions=CFTRI,BRBNMPL|none] [--max-details=400] [--minutes=40] [--json=out.json]
 */
import { writeFileSync } from "node:fs";
import { collectGepnicTenders, planPortalJobs } from "../src/scraper/jobs/gepnic-tenders.ts";
import { collectInstitutionTenders } from "../src/scraper/jobs/institution-tenders.ts";
import { createDryRunSink } from "../src/scraper/lib/tender-sink.ts";
import type { CollectorDistrict } from "../src/scraper/lib/source-districts.ts";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const only = arg("only")?.split(",");
const inst = arg("institutions");
const maxDetails = Number(arg("max-details") ?? 400);
const minutes = Number(arg("minutes") ?? 40);

const D = (slug: string, name: string, stateSlug: string, stateName: string): CollectorDistrict => ({ id: slug, slug, name, stateSlug, stateName });
const DISTRICTS: CollectorDistrict[] = [
  D("bengaluru-urban", "Bengaluru Urban", "karnataka", "Karnataka"),
  D("mysuru", "Mysuru", "karnataka", "Karnataka"),
  D("mandya", "Mandya", "karnataka", "Karnataka"),
  D("pune", "Pune", "maharashtra", "Maharashtra"),
  D("mumbai", "Mumbai", "maharashtra", "Maharashtra"),
  D("chennai", "Chennai", "tamil-nadu", "Tamil Nadu"),
  D("kolkata", "Kolkata", "west-bengal", "West Bengal"),
  D("new-delhi", "New Delhi", "delhi", "Delhi"),
  D("lucknow", "Lucknow", "uttar-pradesh", "Uttar Pradesh"),
  D("hyderabad", "Hyderabad", "telangana", "Telangana"),
];

const sink = createDryRunSink();
const deadlineMs = Date.now() + minutes * 60_000;
const log = (m: string) => console.log(`  · ${m}`);

console.log(`DRY RUN — nothing is written. ${new Date().toISOString()}`);
const plan = planPortalJobs(DISTRICTS);
console.log("portals planned:", plan.jobs.map((j) => `${j.portal.host} (${j.entries.length} followed units)`).join(", "));
console.log("districts with no source:", plan.notCovered.join(", ") || "none");

const started = Date.now();
const g = await collectGepnicTenders(DISTRICTS, { deadlineMs, log, sink, maxDetailsPerPortal: maxDetails, onlyHosts: only });
let i = { attempted: 0, created: 0, skipped: 0, failures: [] as { district: string; error?: string }[] };
if (inst !== "none") {
  const r = await collectInstitutionTenders(DISTRICTS, { deadlineMs: Date.now() + 5 * 60_000, log, sink, onlyCodes: inst?.split(",") });
  i = r;
}

// What it would write, per district and portal.
const perDistrict: Record<string, Record<string, number>> = {};
for (const { t } of sink.report.tenders) {
  const row = (perDistrict[t.locationDistrict] ??= {});
  row[t.portalHost] = (row[t.portalHost] ?? 0) + 1;
}
console.log("\n=== WOULD WRITE (new tenders, per district and portal) ===");
for (const [district, byPortal] of Object.entries(perDistrict).sort()) {
  const total = Object.values(byPortal).reduce((a, b) => a + b, 0);
  console.log(`${district}: ${total}  ${JSON.stringify(byPortal)}`);
}
if (Object.keys(perDistrict).length === 0) console.log("(nothing)");
console.log("\n=== still pending (listed, not yet read because of the page budget) ===");
console.log(JSON.stringify(Object.fromEntries(Object.entries(g.perDistrict).filter(([, v]) => v.pending > 0).map(([k, v]) => [k, v.pending]))));
console.log("\n=== per district (listed on followed units / would create / not ours by PIN) ===");
for (const [k, v] of Object.entries(g.perDistrict).sort()) console.log(`${k}: listed ${v.listed}, would create ${v.created}, pending ${v.pending}, not ours ${v.notOurs}`);
console.log("\n=== per portal ===");
for (const [k, v] of Object.entries(g.perPortal).sort()) console.log(`${k}: ${JSON.stringify(v)}`);
console.log("\nfailures:", JSON.stringify([...g.failures, ...i.failures]));
console.log("run summaries (would become TenderScraperRun rows):");
for (const s of sink.report.runs) console.log(`  ${s.code}: attempted ${s.attempted}, created ${s.created}, skipped ${s.skipped}, failures ${s.failures.length}, budgetExhausted ${s.budgetExhausted}`);
console.log(`\nauthorities that would be created: ${sink.report.authorities.size}; tenders refused by PIN and remembered: ${sink.report.rejected.length}; took ${Math.round((Date.now() - started) / 1000)} s`);

console.log("\n=== samples ===");
const seen: Record<string, number> = {};
for (const { t } of sink.report.tenders) {
  seen[t.locationDistrict] = (seen[t.locationDistrict] ?? 0) + 1;
  if (seen[t.locationDistrict] <= 3) console.log(`${t.locationDistrict} | ${t.portalHost} | ${t.sourceTenderId} | closes ${t.bidSubmissionEnd.toISOString().slice(0, 16)} | PIN ${t.locationPincode ?? "-"} | ${t.title.slice(0, 80)}`);
}
const jsonPath = arg("json");
if (jsonPath) {
  writeFileSync(jsonPath, JSON.stringify({ perDistrict, perDistrictStats: g.perDistrict, perPortal: g.perPortal, failures: [...g.failures, ...i.failures], tenders: sink.report.tenders.map(({ t, authorityShortCode }) => ({ authorityShortCode, host: t.portalHost, id: t.sourceTenderId, district: t.locationDistrict, pincode: t.locationPincode, title: t.title, closes: t.bidSubmissionEnd })) }, null, 1));
  console.log(`json written to ${jsonPath}`);
}
