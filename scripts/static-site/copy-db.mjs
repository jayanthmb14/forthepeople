/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Copies what the public pages need from the live database (SOURCE_DATABASE_URL)
 * into an empty local one (DATABASE_URL), so building 2,000 pages reads the
 * live database once instead of tens of thousands of times: its free plan
 * allows 5 GB of reading a month. Private tables are left out on purpose.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const { SOURCE_DATABASE_URL: source, DATABASE_URL: local } = process.env;
if (!source || !local) throw new Error("SOURCE_DATABASE_URL and DATABASE_URL must be set");
if (!/@?(localhost|127\.0\.0\.1)[:/]/.test(local)) throw new Error("DATABASE_URL must be a local database: it is overwritten");

/** Never copied: people's private details, and logs no public page reads. */
const SKIP = /^(_prisma_migrations|Contribution|Feedback|FeatureVote|TenderSavedByUser|Admin(?!Setting$).*|AIUsageLog|AIProviderSettings|Expense|Subscription|Suggestion|ReviewQueue|NewsIntelligenceLog|NewsActionQueue|TenderScraperRun|.*(Vault|ApiKey|Backup|Session|Audit).*)$/i;
/** Rows to copy where a whole table is not needed. */
const ONLY = {
  AdminSetting: `key LIKE 'kv:%' AND key !~ '(admin|session|totp|vault|rate:|lock)'`,
  ScraperLog: `"startedAt" > now() - interval '45 days'`,
  DataVerification: `"checkedAt" > now() - interval '31 days'`, // what the pages read
};
/** Columns no public page reads, in the tables where they are a large part. */
const LEAVE_OUT = {
  Supporter: ["email", "phone", "razorpayData", "originalName", "originalMessage", "referenceNumber"], // private
  UpdateLog: ["details", "oldValue", "newValue"],
  DataVerification: ["notes", "tolerance", "primaryValue", "secondaryValue", "entityType", "entityId", "reviewItemId"],
};

function psql(url, args) {
  const res = spawnSync("psql", [url, "-X", "-q", "-v", "ON_ERROR_STOP=1", ...args], { encoding: "utf8", maxBuffer: 64e6 });
  // The message could name the server, so only its first words are shown.
  if (res.status !== 0) throw new Error(`psql failed: ${res.stderr.replace(/postgres(ql)?:\/\/\S+/g, "***").replace(/"[\w.-]*neon[\w.-]*"/g, "***").slice(0, 400)}`);
  return res.stdout;
}

const dir = mkdtempSync(path.join(tmpdir(), "ftp-db-"));
try {
  const columnsSql = `select table_name, string_agg(quote_ident(column_name), ',' order by column_name) from information_schema.columns where table_schema = 'public' group by 1`;
  const read = (url) => new Map(psql(url, ["-At", "-F", "\t", "-c", columnsSql]).trim().split("\n").map((l) => l.split("\t")));
  const there = read(source);
  const here = read(local);
  const tables = [...here.keys()].filter((t) => !SKIP.test(t));
  const out = [];
  const into = ["SET session_replication_role = replica;"]; // load in any order
  for (const t of tables) {
    if (!there.has(t)) throw new Error(`table ${t} is missing in the live database: run db:push there first`);
    const missing = here.get(t).split(",").filter((c) => !there.get(t).split(",").includes(c));
    if (missing.length) throw new Error(`${t} lacks ${missing.join(", ")} in the live database: run db:push there first`);
    const leaveOut = LEAVE_OUT[t] ?? [];
    const all = here.get(t).split(",");
    const columns = all.filter((c) => !leaveOut.includes(c.replaceAll('"', "")));
    // A renamed private column must stop the copy, not slip into it.
    if (columns.length !== all.length - leaveOut.length) throw new Error(`${t}: LEAVE_OUT names a column that no longer exists`);
    const file = path.join(dir, t);
    out.push(`\\copy (select ${columns} from "${t}"${ONLY[t] ? ` where ${ONLY[t]}` : ""}) to '${file}'`);
    into.push(`\\copy "${t}" (${columns}) from '${file}'`);
  }
  writeFileSync(path.join(dir, "out.sql"), `BEGIN READ ONLY ISOLATION LEVEL REPEATABLE READ;\n${out.join("\n")}\nCOMMIT;\n`);
  writeFileSync(path.join(dir, "in.sql"), into.join("\n"));
  psql(source, ["-f", path.join(dir, "out.sql")]);
  psql(local, ["-f", path.join(dir, "in.sql")]);
  const sizes = tables.map((t) => [t, statSync(path.join(dir, t)).size]).sort((a, b) => b[1] - a[1]);
  const total = sizes.reduce((n, [, s]) => n + s, 0);
  console.log(`copied ${tables.length} tables, ${(total / 1e6).toFixed(1)} MB; largest: ${sizes.slice(0, 5).map(([t, s]) => `${t} ${(s / 1e6).toFixed(1)}`).join(", ")}`);
  if (total > 20e6) throw new Error("over 20 MB a copy, eight copies a day would use up the free 5 GB a month");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
