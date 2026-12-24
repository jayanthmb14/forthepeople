/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 *
 * Correct the wrong or outdated rows found in the December 2026 check:
 * officers, election results, areas of four city districts, projects,
 * industries and a few others. The lists, with their sources, are the JSON
 * files in scripts/fix-records-2026-12/; the rules are in plan.ts beside them.
 *
 *   npx tsx scripts/fix-records-2026-12.ts                   # trial run, writes nothing
 *   npx tsx scripts/fix-records-2026-12.ts --list            # and names every row
 *   npx tsx scripts/fix-records-2026-12.ts --only=Taluk      # one table
 *   npx tsx scripts/fix-records-2026-12.ts --confirm         # write
 *   npx tsx scripts/fix-records-2026-12.ts --confirm --live  # write to a database that is not on this computer
 *
 * DATABASE_URL from the command line wins over .env.local.
 *
 * A row is matched by its id and its natural key. If a value is neither the
 * one recorded at the check nor the new one, the row has moved on: it is left
 * alone and reported. Running it twice changes nothing the second time.
 *
 * Rows leave the site by `active = false` where the table has that flag. Where
 * a filter in src/lib/data-filters.ts already keeps the row out, it stays as
 * it is. Other rows are deleted, unless something still refers to them (the
 * villages and police stations of a taluk, the results of a school).
 *
 * Everything runs in one transaction. Before the first write, the full old
 * rows go to a dated file outside the repository (--backup-dir=…, else
 * ~/ftp-local/backups).
 */
import { config } from "dotenv";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { Prisma, PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import { TABLES, checkList, decide, toDb, type Decision, type Fix, type Row } from "./fix-records-2026-12/plan";

const flag = (name: string) => process.argv.includes(`--${name}`);
const option = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

const REPO = path.resolve(import.meta.dirname, "..");
const LISTS = ["officers", "elections", "wrongrows"];
const readList = (name: string): Fix[] => JSON.parse(readFileSync(path.join(REPO, "scripts/fix-records-2026-12", `${name}.json`), "utf8"));

const delegate = (table: string) => table[0].toLowerCase() + table.slice(1);
const nameOf = (f: Fix) => {
  const m = f.match;
  return [m.district, m.name ?? f.insert?.name ?? m.constituency ?? m.label ?? m.trainNumber ?? m.slug ?? m.id, m.role, m.year].filter(Boolean).join(" · ");
};

type Tx = Prisma.TransactionClient;
type Model = {
  create(a: { data: Row }): Promise<unknown>;
  update(a: { where: { id: string }; data: Row }): Promise<unknown>;
  deleteMany(a: { where: { id: { in: string[] } } }): Promise<{ count: number }>;
};
const model = (tx: Tx, table: string) => (tx as unknown as Record<string, Model>)[delegate(table)];

interface Planned { fix: Fix; row: Row | null; decision: Decision }

/** Read every row the list names and decide. With `lock`, nobody changes them until the transaction ends. */
async function plan(tx: Tx, fixes: Fix[], lock: boolean): Promise<Planned[]> {
  const rows = (sql: string, ...args: unknown[]) => tx.$queryRawUnsafe<Row[]>(sql, ...args);
  const districts = new Map((await rows(`SELECT id, slug FROM "District"`)).map((d) => [d.id, String(d.slug)]));
  const talukUsers = (await rows(`SELECT table_name FROM information_schema.columns WHERE column_name = 'talukId' AND table_schema = current_schema()`)).map((r) => String(r.table_name));
  const users = async (table: string, id: string): Promise<Record<string, number>> => {
    const from = table === "Taluk" ? talukUsers.map((t) => [t, "talukId"]) : table === "School" ? [["SchoolResult", "schoolId"]] : [];
    const out: Record<string, number> = {};
    for (const [t, column] of from) out[t] = Number((await rows(`SELECT count(*)::int AS n FROM "${t}" WHERE "${column}" = $1`, id))[0].n);
    return out;
  };

  const out: Planned[] = [];
  for (const table of new Set(fixes.map((f) => f.table))) {
    const mine = fixes.filter((f) => f.table === table);
    const end = lock ? " FOR UPDATE" : "";
    const byId = new Map((await rows(`SELECT * FROM "${table}" WHERE id = ANY($1)${end}`, mine.flatMap((f) => f.match.id ?? []))).map((r) => [r.id, r]));
    const key = TABLES[table].key;
    const adds = mine.filter((f) => f.insert);
    const there = adds.length && key ? await rows(`SELECT * FROM "${table}" WHERE "districtId" = ANY($1)`, [...new Set(adds.map((f) => f.match.districtId))]) : [];
    for (const fix of mine) {
      const row = fix.insert ? there.find((r) => key!.every((k) => r[k] === (fix.insert![k] ?? fix.match[k]))) ?? null : byId.get(fix.match.id) ?? null;
      const districtId = fix.insert ? fix.match.districtId : row?.districtId;
      const deletes = row && fix.hide && TABLES[table].hide === "delete";
      out.push({ fix, row, decision: decide(fix, row, districts.get(districtId) ?? null, deletes ? await users(table, String(row.id)) : {}) });
    }
  }
  return out;
}

/** The id a new row gets: the same on every run, so the backup can name it. */
const newId = (f: Fix, data: Row) => `fix2612${createHash("sha256").update([f.table, ...TABLES[f.table].key!.map((k) => String(data[k]))].join("|")).digest("hex").slice(0, 18)}`;

async function saveBackup(tx: Tx, target: string, planned: Planned[]): Promise<string> {
  const dir = path.resolve(option("backup-dir") ?? path.join(homedir(), "ftp-local/backups"));
  if (!path.relative(REPO, dir).startsWith("..")) throw new Error("The backup holds full rows and must stay outside the repository.");
  const projects = planned.filter((p) => p.decision.do === "delete" && p.fix.table === "InfraProject").map((p) => p.fix.match.id);
  // Deleting a project also deletes its timeline (onDelete: Cascade).
  const updates = projects.length ? await tx.$queryRawUnsafe<Row[]>(`SELECT * FROM "InfraUpdate" WHERE "projectId" = ANY($1)`, projects) : [];
  const saved = {
    target,
    at: new Date().toISOString(),
    changed: planned.filter((p) => p.decision.do === "update").map((p) => ({ table: p.fix.table, row: p.row })),
    deleted: [...planned.filter((p) => p.decision.do === "delete").map((p) => ({ table: p.fix.table, row: p.row })), ...updates.map((row) => ({ table: "InfraUpdate", row }))],
    added: planned.flatMap((p) => (p.decision.do === "insert" ? [{ table: p.fix.table, id: newId(p.fix, p.decision.data) }] : [])),
  };
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `fix-records-2026-12-${saved.at.replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(saved, (_k, v) => (typeof v === "bigint" ? String(v) : v), 1), { mode: 0o600, flag: "wx" });
  return file;
}

async function write(tx: Tx, planned: Planned[]): Promise<void> {
  const deletes = new Map<string, string[]>();
  for (const { fix, decision: d } of planned) {
    if (d.do === "update") {
      const data = Object.fromEntries(Object.entries(d.data).map(([k, v]) => [k, k === "sourceUrls" && v === null ? Prisma.DbNull : toDb(k, v)]));
      await model(tx, fix.table).update({ where: { id: fix.match.id! }, data });
    } else if (d.do === "insert") await model(tx, fix.table).create({ data: { id: newId(fix, d.data), ...d.data } });
    else if (d.do === "delete") deletes.set(fix.table, [...(deletes.get(fix.table) ?? []), fix.match.id!]);
  }
  for (const [table, ids] of deletes) {
    const { count } = await model(tx, table).deleteMany({ where: { id: { in: ids } } });
    if (count !== ids.length) throw new Error(`${table}: expected to delete ${ids.length} rows, deleted ${count}. Nothing was written.`);
  }
}

const COLUMNS = { update: "change", insert: "add", delete: "remove", done: "already right", gone: "already gone", filtered: "kept out by a filter", skip: "LEFT ALONE" } as const;

function report(planned: Planned[]): void {
  if (flag("list")) {
    for (const { fix, decision: d } of planned) {
      const what = d.do === "update" ? `change ${Object.keys(d.data).join(", ")}` : COLUMNS[d.do];
      console.log(`${fix.table} · ${nameOf(fix)}: ${what} [${fix.sources[0]?.url ?? fix.note}]`);
    }
  }
  const tables = [...new Set(planned.map((p) => p.fix.table))];
  console.table(
    Object.fromEntries(
      tables.map((t) => [t, Object.fromEntries(Object.entries(COLUMNS).map(([k, label]) => [label, planned.filter((p) => p.fix.table === t && p.decision.do === k).length]))]),
    ),
  );
  for (const { fix, decision: d } of planned) if (d.do === "skip") console.log(`Left alone: ${fix.table} ${fix.match.id ?? ""} ${nameOf(fix)}: ${d.why}`);
}

async function main() {
  config({ path: [path.join(REPO, ".env.local"), path.join(REPO, ".env")], quiet: true });
  const url = new URL(process.env.DATABASE_URL!);
  const target = `${url.hostname}${url.pathname}`;
  const local = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
  const confirm = flag("confirm");
  if (confirm && !local && !flag("live")) throw new Error(`${target} is not on this computer. Add --live to write to it.`);

  const all = LISTS.flatMap(readList);
  checkList(all);
  const only = option("only");
  if (only && !(only in TABLES)) throw new Error(`Unknown table: ${only}`);
  const fixes = only ? all.filter((f) => f.table === only) : all;
  console.log(`Database: ${target}. ${fixes.length} corrections, ${confirm ? "writing" : "trial run"}.`);

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    if (!confirm) {
      report(await plan(prisma, fixes, false));
      console.log("Nothing was written. Add --confirm to write.");
      return;
    }
    const done = await prisma.$transaction(
      async (tx) => {
        const planned = await plan(tx, fixes, true);
        const writes = planned.filter((p) => ["update", "insert", "delete"].includes(p.decision.do)).length;
        report(planned);
        if (!writes) return { writes, file: null };
        const file = await saveBackup(tx, target, planned);
        await write(tx, planned);
        return { writes, file };
      },
      { timeout: 600_000, maxWait: 30_000 },
    );
    console.log(done.writes ? `Done: ${done.writes} rows written in one transaction. Old rows: ${done.file}` : "Nothing to do.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
