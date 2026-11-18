/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Dry run of the official-exams job: reads every official source live and the
 * stored exams (SELECT only, through a read-only view that has no write
 * methods), and prints what a real run would write. Writes nothing.
 *
 *   npx tsx scripts/dry-run-exams.ts
 */
import "./_env"; // MUST be first: loads .env + .env.local before any module reads process.env
import { collectOfficialExams } from "@/scraper/jobs/exams";

(async () => {
  const logs: string[] = [];
  const res = await collectOfficialExams((m) => logs.push(m), { dryRun: true, deadlineMs: Date.now() + 100_000 });
  console.log("\n== log ==");
  for (const l of logs) console.log("  " + l);
  console.log("\n== sources ==");
  for (const s of res.sources) console.log(`  ${s.ok ? "ok     " : s.blocked ? "BLOCKED" : "FAILED "} ${s.source}: ${s.ok ? `${s.exams} exam(s)` : s.error}`);
  console.log(`\n== would write: ${res.recordsNew} new, ${res.recordsUpdated} updated ==`);
  for (const w of res.plan ?? []) {
    console.log(`\n[${w.action.toUpperCase()}] ${w.shortName}  (${w.place}${w.rowId ? `, row ${w.rowId.slice(-6)}` : ""})  status → ${w.status}`);
    console.log(`  ${w.title}`);
    for (const c of w.changes) console.log(`    ${c.field}: ${c.old ?? "(empty)"} → ${c.new ?? "(empty)"}`);
  }
  console.log(`\nsuccess=${res.success}${res.error ? `  error=${res.error}` : ""}`);
  process.exit(0);
})();
