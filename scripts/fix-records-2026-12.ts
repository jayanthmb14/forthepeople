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
 *   npx tsx scripts/fix-records-2026-12.ts --undo=<backup file>            # trial run of taking it back
 *   npx tsx scripts/fix-records-2026-12.ts --undo=<backup file> --confirm  # take it back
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
 * ~/ftp-local/backups). --undo reads that file and puts back every row that is
 * still as this script left it; a row changed since then is left alone.
 */
import { config } from "dotenv";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { Prisma, PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import { TABLES, checkList, decide, same, toDb, type Decision, type Fix, type Row } from "./fix-records-2026-12/plan";

const flag = (name: string) => process.argv.includes(`--${name}`);
const option = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);

const KNOWN_ARGS = /^--(confirm|live|list|(only|backup-dir|undo)=.+)$/;

const REPO = path.resolve(import.meta.dirname, "..");
const LISTS = ["officers", "elections", "wrongrows"];
const readList = (name: string): Fix[] => {
  try {
    const list: unknown = JSON.parse(readFileSync(path.join(REPO, "scripts/fix-records-2026-12", `${name}.json`), "utf8"));
    if (Array.isArray(list) && list.every((f) => f?.table && f.match && Array.isArray(f.sources))) return list;
    throw new Error("not a list of corrections");
  } catch (e) {
    throw new Error(`${name}.json cannot be used: ${(e as Error).message}`);
  }
};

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

interface Backup {
  target: string;
  at: string;
  /** The full old row, and the values written over it. */
  changed: { table: string; row: Row; wrote: Row }[];
  deleted: { table: string; row: Row }[];
  added: { table: string; id: string; wrote: Row }[];
}

async function saveBackup(tx: Tx, target: string, planned: Planned[]): Promise<string> {
  const dir = path.resolve(option("backup-dir") ?? path.join(homedir(), "ftp-local/backups"));
  if (!path.relative(REPO, dir).startsWith("..")) throw new Error("The backup holds full rows and must stay outside the repository.");
  const projects = planned.filter((p) => p.decision.do === "delete" && p.fix.table === "InfraProject").map((p) => p.fix.match.id);
  // Deleting a project also deletes its timeline (onDelete: Cascade).
  const updates = projects.length ? await tx.$queryRawUnsafe<Row[]>(`SELECT * FROM "InfraUpdate" WHERE "projectId" = ANY($1)`, projects) : [];
  const saved = {
    target,
    at: new Date().toISOString(),
    changed: planned.flatMap((p) => (p.decision.do === "update" ? [{ table: p.fix.table, row: p.row!, wrote: p.decision.data }] : [])),
    deleted: [...planned.filter((p) => p.decision.do === "delete").map((p) => ({ table: p.fix.table, row: p.row! })), ...updates.map((row) => ({ table: "InfraUpdate", row }))],
    added: planned.flatMap((p) => (p.decision.do === "insert" ? [{ table: p.fix.table, id: newId(p.fix, p.decision.data), wrote: p.decision.data }] : [])),
  } satisfies Backup;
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

/** Put back what a backup file holds, row by row, where the row is still as this script left it. */
async function undo(tx: Tx, backup: Backup, confirm: boolean): Promise<void> {
  const left: string[] = [];
  const count = { restored: 0, "put back": 0, "taken out": 0 };
  const now = async (table: string, id: unknown): Promise<Row | undefined> => {
    if (!(table in TABLES) && table !== "InfraUpdate") throw new Error(`Unknown table: ${table}`);
    return (await tx.$queryRawUnsafe<Row[]>(`SELECT * FROM "${table}" WHERE id = $1 FOR UPDATE`, id))[0];
  };
  const asWritten = (row: Row, wrote: Row) => Object.entries(wrote).every(([k, v]) => same(row[k], v));
  // Added rows go first: an old taluk may need the address of a new one.
  for (const { table, id, wrote } of backup.added) {
    const row = await now(table, id);
    if (!row) continue;
    if (!asWritten(row, wrote)) left.push(`${table} ${id}`);
    else {
      count["taken out"]++;
      if (confirm) await tx.$executeRawUnsafe(`DELETE FROM "${table}" WHERE id = $1`, id);
    }
  }
  for (const { table, row, wrote } of backup.changed) {
    const stored = await now(table, row.id);
    if (stored && asWritten(stored, Object.fromEntries(Object.keys(wrote).map((k) => [k, row[k]])))) continue;
    if (!stored || !asWritten(stored, wrote)) left.push(`${table} ${row.id}`);
    else {
      count.restored++;
      const columns = [...Object.keys(wrote), "updatedAt"].filter((k) => k in stored).map((k) => `"${k}"`).join(", ");
      if (confirm) await tx.$executeRawUnsafe(`UPDATE "${table}" SET (${columns}) = (SELECT ${columns} FROM jsonb_populate_record(NULL::"${table}", $2::jsonb)) WHERE id = $1`, row.id, JSON.stringify(row));
    }
  }
  for (const { table, row } of backup.deleted) {
    if (await now(table, row.id)) continue;
    count["put back"]++;
    if (confirm) await tx.$executeRawUnsafe(`INSERT INTO "${table}" SELECT * FROM jsonb_populate_record(NULL::"${table}", $1::jsonb)`, JSON.stringify(row));
  }
  console.table(count);
  for (const l of left) console.log(`Left alone: ${l}: changed since this script wrote it`);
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
  // A mistyped option must not turn "one table" into "everything".
  const wrong = process.argv.slice(2).filter((a) => !KNOWN_ARGS.test(a));
  if (wrong.length) throw new Error(`Unknown option: ${wrong.join(" ")}. See the top of this file.`);
  config({ path: [path.join(REPO, ".env.local"), path.join(REPO, ".env")], quiet: true });
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  const url = new URL(process.env.DATABASE_URL);
  // The driver lets ?host= win over the name in the address.
  const host = url.searchParams.get("host") ?? url.hostname;
  const target = `${host}${url.pathname}`;
  const local = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(host);
  const confirm = flag("confirm");
  if (confirm && !local && !flag("live")) throw new Error(`${target} is not on this computer. Add --live to write to it.`);
  if (local && flag("live")) throw new Error(`--live was given, but ${target} is on this computer. Set DATABASE_URL to the live database.`);

  const undoFile = option("undo");
  if (undoFile) {
    const backup = JSON.parse(readFileSync(path.resolve(undoFile), "utf8")) as Backup;
    if (backup.target !== target) throw new Error(`This backup is of ${backup.target}, not of ${target}.`);
    if (![...backup.changed, ...backup.added].every((r) => r.wrote)) throw new Error("This backup does not say what was written, so it cannot be taken back row by row.");
    console.log(`Database: ${target}. Taking back the run of ${backup.at}, ${confirm ? "writing" : "trial run"}.`);
    const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
    try {
      await prisma.$transaction((tx) => undo(tx, backup, confirm), { timeout: 600_000, maxWait: 30_000 });
    } finally {
      await prisma.$disconnect();
    }
    console.log(confirm ? "Done." : "Nothing was written. Add --confirm to write.");
    return;
  }

  const all = LISTS.flatMap(readList);
  checkList(all);
  const only = option("only");
  if (only && !(only in TABLES)) throw new Error(`Unknown table: ${only}`);
  const fixes = only ? all.filter((f) => f.table === only) : all;
  console.log(`Database: ${target}. ${fixes.length} corrections, ${confirm ? "writing" : "trial run"}.`);

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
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
  if (flag("confirm")) console.error("Nothing was written: the run stops as a whole when something fails.");
  process.exit(1);
});
